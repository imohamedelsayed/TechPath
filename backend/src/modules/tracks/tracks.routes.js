const express = require("express");
const { z } = require("zod");
const { createAuth } = require("../../shared/middleware/auth");
const { AppError } = require("../../shared/errors/AppError");
const { recommendTracks, parseWeights } = require("./recommendation.service");
const { createSkillsService } = require("./skills.service");

const difficulty = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);
const slugPattern = /^[a-z0-9-]+$/;
const stringList = z.array(z.string().trim().min(1).max(500)).max(30);

async function assertFamilyExists(prisma, familyId) {
  if (!familyId || !prisma.trackFamily?.findUnique) return;
  const family = await prisma.trackFamily.findUnique({ where: { id: familyId }, select: { id: true } });
  if (!family) throw new AppError("Learning area not found.", { statusCode: 400, code: "TRACK_FAMILY_NOT_FOUND" });
}

function createTracksRouter({ prisma }) {
  const router = express.Router();
  const { authenticate, adminOnly } = createAuth({ prisma });
  const skillsService = createSkillsService({ prisma });

  function requireAdminForFlag(paramName) {
    return (req, res, next) => {
      if (req.query?.[paramName] !== "true") return next();
      return authenticate(req, res, (authError) => {
        if (authError) return next(authError);
        return adminOnly(req, res, next);
      });
    };
  }

  router.get("/families", async (_req, res, next) => {
    try {
      const families = await prisma.trackFamily.findMany({
        select: { id: true, slug: true, title: true, category: true, description: true },
        orderBy: [{ title: "asc" }, { id: "asc" }],
      });
      res.json({ families });
    } catch (e) {
      next(e);
    }
  });

  router.get("/skills", async (req, res, next) => {
    try {
      const q = String(req.query.q || "").trim().slice(0, 100);
      const skills = await prisma.skill.findMany({
        where: q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
              ],
            }
          : {},
        include: { trackSkills: { include: { track: true } } },
        orderBy: [{ name: "asc" }, { id: "asc" }],
      });
      res.json({ skills });
    } catch (e) {
      next(e);
    }
  });

  router.post("/skills", authenticate, adminOnly, async (req, res, next) => {
    try {
      const input = z
        .object({
          slug: z.string().regex(slugPattern).max(100),
          name: z.string().trim().min(2).max(100),
          description: z.string().max(500).default(""),
        })
        .parse(req.body);
      res.status(201).json({ skill: await prisma.skill.create({ data: input }) });
    } catch (e) {
      next(e);
    }
  });

  router.patch("/skills/:id", authenticate, adminOnly, async (req, res, next) => {
    try {
      const body = z
        .object({
          name: z.string().trim().min(2).max(100).optional(),
          description: z.string().max(500).optional(),
        })
        .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.")
        .parse(req.body);
      res.json({ skill: await prisma.skill.update({ where: { id: req.params.id }, data: body }) });
    } catch (e) {
      next(e);
    }
  });

  router.post("/skills/:id/prerequisites", authenticate, adminOnly, async (req, res, next) => {
    try {
      const { prerequisiteId } = z.object({ prerequisiteId: z.string().min(1) }).parse(req.body);
      if (prisma.skill?.findMany) {
        const skills = await prisma.skill.findMany({
          where: { id: { in: [...new Set([req.params.id, prerequisiteId])] } },
          select: { id: true },
        });
        const found = new Set(skills.map((item) => item.id));
        if (!found.has(req.params.id) || !found.has(prerequisiteId)) {
          throw new AppError("Skill not found.", { statusCode: 404, code: "SKILL_NOT_FOUND" });
        }
      }
      res
        .status(201)
        .json({ prerequisite: await skillsService.addPrerequisite(req.params.id, prerequisiteId) });
    } catch (e) {
      next(e);
    }
  });

  router.get("/", requireAdminForFlag("includeInactive"), async (req, res, next) => {
    try {
      const filters = z
        .object({
          q: z.string().trim().max(100).optional(),
          category: z.string().trim().max(50).optional(),
          difficulty: difficulty.optional(),
          family: z.string().trim().max(80).optional(),
          includeInactive: z.enum(["true", "false"]).optional(),
        })
        .parse(req.query);
      const { q, category, difficulty: level, family, includeInactive } = filters;
      const tracks = await prisma.track.findMany({
        where: {
          ...(includeInactive === "true" ? {} : { active: true }),
          ...(category ? { category } : {}),
          ...(level ? { difficulty: level } : {}),
          ...(family ? { family: { slug: family } } : {}),
          ...(q
            ? {
                OR: [
                  { title: { contains: q, mode: "insensitive" } },
                  { description: { contains: q, mode: "insensitive" } },
                  { category: { contains: q, mode: "insensitive" } },
                  { family: { title: { contains: q, mode: "insensitive" } } },
                ],
              }
            : {}),
        },
        include: {
          family: { select: { slug: true, title: true, description: true, expectedOutcomes: true } },
          skills: { include: { skill: true }, orderBy: { order: "asc" } },
          stages: { orderBy: { order: "asc" } },
        },
        orderBy: [{ family: { title: "asc" } }, { difficulty: "asc" }],
      });
      res.json({ tracks });
    } catch (e) {
      next(e);
    }
  });

  router.get("/recommendations", authenticate, async (req, res, next) => {
    try {
      const [storedProfile, tracks, userSkills, assessments] = await Promise.all([
        prisma.userPreferences.findUnique({
          where: { userId: req.user.sub },
          include: { tracks: { include: { track: true } } },
        }),
        prisma.track.findMany({
          where: { active: true },
          include: {
            skills: { include: { skill: true }, orderBy: { order: "asc" } },
            stages: { orderBy: { order: "asc" } },
            family: {
              include: {
                prerequisites: { include: { prerequisite: true } },
                resources: { include: { resource: true } },
              },
            },
          },
        }),
        prisma.userSkill.findMany({ where: { userId: req.user.sub } }),
        prisma.assessmentAttempt.findMany({
          where: { userId: req.user.sub, status: "COMPLETED" },
          orderBy: { completedAt: "desc" },
        }),
      ]);
      const profile = { ...(storedProfile || {}), tracks: storedProfile?.tracks || [] };
      const recommendations = recommendTracks(tracks, profile, userSkills, assessments).slice(0, 5);
      await Promise.all(
        recommendations.map(({ id, score, reasons, scoreBreakdown, gaps, startingPoint, assessmentAttemptId }) =>
          prisma.recommendation.upsert({
            where: { userId_trackId: { userId: req.user.sub, trackId: id } },
            create: {
              userId: req.user.sub,
              trackId: id,
              score,
              explanation: reasons.join(" "),
              scoreBreakdown,
              gaps,
              startingPoint,
              assessmentAttemptId,
            },
            update: {
              score,
              explanation: reasons.join(" "),
              scoreBreakdown,
              gaps,
              startingPoint,
              assessmentAttemptId,
            },
          }),
        ),
      );
      await prisma.recommendation.deleteMany({
        where: { userId: req.user.sub, trackId: { notIn: recommendations.map((item) => item.id) } },
      });
      res.json({ recommendations, weights: parseWeights() });
    } catch (e) {
      next(e);
    }
  });

  router.get("/:slug", async (req, res, next) => {
    try {
      const track = await prisma.track.findUnique({
        where: { slug: req.params.slug },
        include: {
          family: {
            include: {
              prerequisites: { include: { prerequisite: { select: { slug: true, title: true } } } },
            },
          },
          skills: {
            include: { skill: { include: { prerequisites: { include: { prerequisite: true } } } } },
            orderBy: { order: "asc" },
          },
          stages: {
            include: { topics: { include: { skill: true }, orderBy: { order: "asc" } } },
            orderBy: { order: "asc" },
          },
        },
      });
      if (!track || !track.active) {
        throw new AppError("Track not found.", { statusCode: 404, code: "TRACK_NOT_FOUND" });
      }
      const skillIds = track.skills.map((item) => item.skillId);
      const relevance = [
        ...(track.familyId ? [{ families: { some: { familyId: track.familyId } } }] : []),
        ...(skillIds.length ? [{ resourceSkills: { some: { skillId: { in: skillIds } } } }] : []),
      ];
      const resources = await prisma.resource.findMany({
        where: {
          verificationStatus: { in: ["VERIFIED_FREE", "VERIFIED"] },
          ...(relevance.length ? { OR: relevance } : { id: { in: [] } }),
        },
        include: { resourceSkills: { include: { skill: true } } },
        orderBy: [{ name: "asc" }, { provider: "asc" }, { id: "asc" }],
      });
      res.json({ track, resources });
    } catch (e) {
      next(e);
    }
  });

  router.post("/", authenticate, adminOnly, async (req, res, next) => {
    try {
      const body = z
        .object({
          slug: z.string().regex(slugPattern).max(100),
          title: z.string().trim().min(3).max(100),
          category: z.string().trim().min(2).max(50),
          description: z.string().trim().min(20).max(2000),
          difficulty,
          estimatedWeeks: z.number().int().min(1).max(300),
          estimatedHours: z.number().int().min(1).max(5000).optional(),
          familyId: z.string().min(1).nullable().optional(),
          learningObjectives: stringList.optional(),
          expectedOutcomes: stringList.optional(),
        })
        .parse(req.body);
      await assertFamilyExists(prisma, body.familyId);
      res.status(201).json({ track: await prisma.track.create({ data: body }) });
    } catch (e) {
      next(e);
    }
  });

  router.patch("/:id", authenticate, adminOnly, async (req, res, next) => {
    try {
      const body = z
        .object({
          title: z.string().trim().min(3).max(100).optional(),
          category: z.string().trim().min(2).max(50).optional(),
          description: z.string().trim().min(20).max(2000).optional(),
          difficulty: difficulty.optional(),
          estimatedWeeks: z.number().int().min(1).max(300).optional(),
          estimatedHours: z.number().int().min(1).max(5000).optional(),
          familyId: z.string().min(1).nullable().optional(),
          learningObjectives: stringList.optional(),
          expectedOutcomes: stringList.optional(),
          active: z.boolean().optional(),
        })
        .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.")
        .parse(req.body);
      await assertFamilyExists(prisma, body.familyId);
      res.json({ track: await prisma.track.update({ where: { id: req.params.id }, data: body }) });
    } catch (e) {
      next(e);
    }
  });

  router.delete("/:id", authenticate, adminOnly, async (req, res, next) => {
    try {
      if (prisma.track?.findUnique) {
        const existing = await prisma.track.findUnique({ where: { id: req.params.id }, select: { id: true } });
        if (!existing) throw new AppError("Track not found.", { statusCode: 404, code: "TRACK_NOT_FOUND" });
      }
      await prisma.track.delete({ where: { id: req.params.id } });
      res.status(204).end();
    } catch (e) {
      next(e);
    }
  });

  router.post("/:id/skills", authenticate, adminOnly, async (req, res, next) => {
    try {
      const input = z
        .object({
          skillId: z.string().min(1),
          order: z.number().int().min(1),
          targetLevel: z.number().int().min(0).max(100).default(60),
          estimatedHours: z.number().int().min(1).max(1000).default(10),
        })
        .parse(req.body);
      if (prisma.track?.findUnique && prisma.skill?.findUnique) {
        const [trackRecord, skillRecord] = await Promise.all([
          prisma.track.findUnique({ where: { id: req.params.id }, select: { id: true } }),
          prisma.skill.findUnique({ where: { id: input.skillId }, select: { id: true } }),
        ]);
        if (!trackRecord) throw new AppError("Track not found.", { statusCode: 404, code: "TRACK_NOT_FOUND" });
        if (!skillRecord) throw new AppError("Skill not found.", { statusCode: 404, code: "SKILL_NOT_FOUND" });
      }
      res.status(201).json({
        trackSkill: await prisma.trackSkill.upsert({
          where: { trackId_skillId: { trackId: req.params.id, skillId: input.skillId } },
          create: { trackId: req.params.id, ...input },
          update: input,
        }),
      });
    } catch (e) {
      next(e);
    }
  });

  router.delete("/:id/skills/:skillId", authenticate, adminOnly, async (req, res, next) => {
    try {
      await prisma.trackSkill.delete({
        where: { trackId_skillId: { trackId: req.params.id, skillId: req.params.skillId } },
      });
      res.status(204).end();
    } catch (e) {
      next(e);
    }
  });

  router.post("/:id/stages", authenticate, adminOnly, async (req, res, next) => {
    try {
      const input = z
        .object({
          title: z.string().trim().min(2).max(120),
          description: z.string().trim().max(1000).default(""),
          order: z.number().int().min(1),
          estimatedHours: z.number().int().min(1).max(2000).default(10),
          learningObjectives: stringList.optional(),
          projectBrief: z.string().trim().max(2000).nullable().optional(),
          topics: z
            .array(
              z.object({
                skillId: z.string().min(1),
                title: z.string().trim().min(2).max(120),
                description: z.string().trim().max(1000).default(""),
                activityType: z.string().trim().max(40).optional(),
                completionCriteria: z.string().trim().max(500).optional(),
                estimatedMinutes: z.number().int().min(1).max(10000).optional(),
              }),
            )
            .min(1)
            .max(50),
        })
        .parse(req.body);
      if (prisma.track?.findUnique) {
        const trackRecord = await prisma.track.findUnique({ where: { id: req.params.id }, select: { id: true } });
        if (!trackRecord) throw new AppError("Track not found.", { statusCode: 404, code: "TRACK_NOT_FOUND" });
      }
      const uniqueSkillIds = [...new Set(input.topics.map((topic) => topic.skillId))];
      if (prisma.skill?.findMany) {
        const foundSkills = await prisma.skill.findMany({ where: { id: { in: uniqueSkillIds } }, select: { id: true } });
        if (foundSkills.length !== uniqueSkillIds.length) {
          throw new AppError("One or more stage skills do not exist.", { statusCode: 400, code: "SKILL_NOT_FOUND" });
        }
      }
      const { topics, ...stage } = input;
      const result = await prisma.$transaction(async (tx) => {
        const [current, existingLinks] = await Promise.all([
          tx.trackSkill.findFirst({
            where: { trackId: req.params.id },
            orderBy: { order: "desc" },
            select: { order: true },
          }),
          tx.trackSkill.findMany({
            where: { trackId: req.params.id, skillId: { in: uniqueSkillIds } },
            select: { skillId: true },
          }),
        ]);
        const created = await tx.roadmapStage.create({
          data: {
            trackId: req.params.id,
            ...stage,
            topics: { create: topics.map((topic, index) => ({ ...topic, order: index + 1 })) },
          },
          include: { topics: true },
        });
        const existingSet = new Set(existingLinks.map((item) => item.skillId));
        let nextOrder = (current?.order || 0) + 1;
        for (const skillId of uniqueSkillIds) {
          if (existingSet.has(skillId)) continue;
          await tx.trackSkill.create({
            data: {
              trackId: req.params.id,
              skillId,
              order: nextOrder,
            },
          });
          nextOrder += 1;
        }
        return created;
      });
      res.status(201).json({ stage: result });
    } catch (e) {
      next(e);
    }
  });

  router.delete("/:id/stages/:stageId", authenticate, adminOnly, async (req, res, next) => {
    try {
      const stageRecord = await prisma.roadmapStage.findFirst({
        where: { id: req.params.stageId, trackId: req.params.id },
        select: { id: true },
      });
      if (!stageRecord) throw new AppError("Stage not found.", { statusCode: 404, code: "STAGE_NOT_FOUND" });
      await prisma.roadmapStage.delete({ where: { id: stageRecord.id } });
      res.status(204).end();
    } catch (e) {
      next(e);
    }
  });

  return router;
}

module.exports = { createTracksRouter };
