const express = require("express");
const { z } = require("zod");
const { createAuth } = require("../../shared/middleware/auth");
const { AppError } = require("../../shared/errors/AppError");

const VERIFIED_STATUSES = ["VERIFIED_FREE", "VERIFIED"];

function createLearningRouter({ prisma }) {
  const router = express.Router();
  const { authenticate } = createAuth({ prisma });
  router.use(authenticate);

  router.get("/dashboard", async (req, res, next) => {
    try {
      const [roadmaps, progress, skills, storedRecommendations, history] = await Promise.all([
        prisma.userRoadmap.findMany({ where: { userId: req.user.sub }, include: { track: true }, orderBy: { updatedAt: "desc" } }),
        prisma.userProgress.findMany({ where: { userId: req.user.sub }, include: { topic: { include: { stage: true } }, skill: true }, orderBy: { updatedAt: "desc" } }),
        prisma.userSkill.findMany({ where: { userId: req.user.sub }, include: { skill: true } }),
        prisma.recommendation.findMany({
          where: { userId: req.user.sub },
          include: { track: true, assessmentAttempt: { select: { resultLevel: true, evidenceStatus: true } } },
          orderBy: { score: "desc" },
          take: 3,
        }),
        prisma.learningEvent.findMany({ where: { userId: req.user.sub }, include: { skill: true, topic: true }, orderBy: { happenedAt: "desc" }, take: 10 }),
      ]);
      const completed = progress.filter((p) => p.status === "COMPLETED").length;
      const started = progress.filter((p) => p.status === "IN_PROGRESS").length;
      const currentTrackId = roadmaps[0]?.trackId;
      const sequence = progress
        .filter((p) => !currentTrackId || p.topic?.stage?.trackId === currentTrackId)
        .sort((a, b) => (a.topic?.stage?.order || 0) - (b.topic?.stage?.order || 0) || (a.topic?.order || 0) - (b.topic?.order || 0));
      const next = sequence.find((p) => p.status !== "COMPLETED");
      const ratings = new Map(skills.map((item) => [item.skillId, item]));
      const roadmapSkills = [...new Map(progress.map((item) => [item.skillId, item.skill])).values()];
      const selfReportedSkills = roadmapSkills.map((skill) => ({
        skillId: skill.id,
        name: skill.name,
        level: ratings.get(skill.id)?.level || 0,
        selfReported: ratings.get(skill.id)?.selfReported ?? true,
        updatedAt: ratings.get(skill.id)?.updatedAt || null,
      }));
      // Persisted recommendations store the explanation text; expose the same
      // reasons/readiness shape as GET /tracks/recommendations so every consumer
      // can render the evidence consistently.
      const recommendations = storedRecommendations.map(({ assessmentAttempt, explanation, ...item }) => ({
        ...item,
        reasons: explanation ? [explanation] : [],
        readiness: assessmentAttempt
          ? { level: assessmentAttempt.resultLevel, evidence: assessmentAttempt.evidenceStatus }
          : undefined,
      }));
      res.json({
        roadmaps,
        statistics: {
          completedTopics: completed,
          activeTopics: started,
          skillsTracked: selfReportedSkills.length,
          progressPercent: progress.length ? Math.round(completed / progress.length * 100) : 0,
        },
        nextStep: next || null,
        completedSkills: skills.filter((s) => s.level >= 60).map((s) => s.skill.name),
        selfReportedSkills,
        recommendations,
        history,
      });
    } catch (e) { next(e); }
  });

  router.get("/history", async (req, res, next) => {
    try {
      const events = await prisma.learningEvent.findMany({ where: { userId: req.user.sub }, include: { skill: true, topic: true }, orderBy: { happenedAt: "desc" }, take: 100 });
      res.json({ events });
    } catch (e) { next(e); }
  });

  router.post("/roadmaps", async (req, res, next) => {
    try {
      const { trackId, assessmentAttemptId } = z.object({ trackId: z.string().min(1), assessmentAttemptId: z.string().min(1).optional() }).parse(req.body);
      const track = await prisma.track.findUnique({
        where: { id: trackId },
        include: {
          family: { include: { prerequisites: { include: { prerequisite: true } } } },
          skills: { include: { skill: true }, orderBy: { order: "asc" } },
          stages: { include: { topics: { include: { skill: true }, orderBy: { order: "asc" } } }, orderBy: { order: "asc" } },
        },
      });
      if (!track || !track.active) throw new AppError("Track not found.", { statusCode: 404, code: "TRACK_NOT_FOUND" });
      // Creating a roadmap for a track the learner already follows is idempotent: return the
      // existing plan instead of stacking duplicate roadmaps and progress rows.
      const existingRoadmap = await prisma.userRoadmap.findFirst({
        where: { userId: req.user.sub, trackId },
        orderBy: { createdAt: "desc" },
      });
      if (existingRoadmap) return res.status(200).json({ roadmap: existingRoadmap });
      const preferences = await prisma.userPreferences.findUnique({ where: { userId: req.user.sub } });
      const selectedAttempt = assessmentAttemptId
        ? await prisma.assessmentAttempt.findFirst({ where: { id: assessmentAttemptId, userId: req.user.sub, familyId: track.familyId, status: "COMPLETED" } })
        : track.familyId ? await prisma.assessmentAttempt.findFirst({ where: { userId: req.user.sub, familyId: track.familyId, status: "COMPLETED" }, orderBy: { completedAt: "desc" } }) : null;
      if (assessmentAttemptId && !selectedAttempt) throw new AppError("Assessment result does not match this track.", { statusCode: 400, code: "ASSESSMENT_TRACK_MISMATCH" });
      if (track.difficulty === "ADVANCED" && (selectedAttempt?.resultLevel !== "ADVANCED" || selectedAttempt.evidenceStatus !== "ASSESSED")) {
        throw new AppError("Complete an assessed advanced placement before creating this roadmap.", { statusCode: 403, code: "TRACK_NOT_READY" });
      }
      const attemptSupportsIntermediate = selectedAttempt?.evidenceStatus === "ASSESSED" && ["INTERMEDIATE", "ADVANCED"].includes(selectedAttempt.resultLevel);
      if (track.difficulty === "INTERMEDIATE" && !attemptSupportsIntermediate) {
        const userSkills = await prisma.userSkill.findMany({ where: { userId: req.user.sub, skillId: { in: track.skills.map((item) => item.skillId) } } });
        const demonstrated = userSkills.filter((item) => item.level >= 65).length;
        if (demonstrated < 3 && preferences?.experienceLevel !== "INTERMEDIATE") {
          throw new AppError("Complete the assessment or demonstrate core skills before creating this intermediate roadmap.", { statusCode: 403, code: "TRACK_NOT_READY" });
        }
      }
      const prerequisiteIds = track.difficulty === "BEGINNER" ? [] : (track.family?.prerequisites || []).map((item) => item.prerequisiteId);
      const prerequisiteAttempts = prerequisiteIds.length
        ? await prisma.assessmentAttempt.findMany({ where: { userId: req.user.sub, familyId: { in: prerequisiteIds }, status: "COMPLETED", evidenceStatus: "ASSESSED" } })
        : [];
      const completedPrerequisiteIds = new Set(prerequisiteAttempts.map((item) => item.familyId));
      const prerequisiteGaps = (track.family?.prerequisites || []).filter((item) => !completedPrerequisiteIds.has(item.prerequisiteId)).map((item) => item.prerequisite.title);
      if (prerequisiteGaps.length && track.difficulty !== "BEGINNER") {
        throw new AppError(`Complete a placement assessment for prerequisite learning areas: ${prerequisiteGaps.join(", ")}.`, {
          statusCode: 403,
          code: "PREREQUISITES_NOT_MET",
          details: { prerequisites: prerequisiteGaps },
        });
      }
      const planSnapshot = {
        version: 1,
        track: {
          id: track.id,
          slug: track.slug,
          title: track.title,
          difficulty: track.difficulty,
          estimatedHours: track.estimatedHours,
          estimatedWeeksAtCurrentPace: Math.ceil(track.estimatedHours / Math.max(1, preferences?.weeklyHours || 5)),
          learningObjectives: track.learningObjectives,
          expectedOutcomes: track.expectedOutcomes,
        },
        assessment: selectedAttempt ? { id: selectedAttempt.id, resultLevel: selectedAttempt.resultLevel, evidenceStatus: selectedAttempt.evidenceStatus, weakSkills: selectedAttempt.weakSkills } : null,
        prerequisiteGaps,
        stages: track.stages.map((stage) => ({
          id: stage.id,
          title: stage.title,
          description: stage.description,
          learningObjectives: stage.learningObjectives,
          projectBrief: stage.projectBrief,
          estimatedHours: stage.estimatedHours,
          topics: stage.topics.map((topic) => ({
            id: topic.id,
            title: topic.title,
            skill: topic.skill.name,
            activityType: topic.activityType,
            completionCriteria: topic.completionCriteria,
            estimatedMinutes: topic.estimatedMinutes,
          })),
        })),
        generatedAt: new Date().toISOString(),
      };
      const topics = track.stages.flatMap((stage) => stage.topics.map((topic) => ({ userId: req.user.sub, skillId: topic.skillId, topicId: topic.id })));
      const persistRoadmap = async (tx) => {
        const created = await tx.userRoadmap.create({ data: { userId: req.user.sub, trackId, title: `${track.title} roadmap`, planSnapshot, assessmentAttemptId: selectedAttempt?.id || null } });
        if (preferences) await tx.userTrackInterest.upsert({ where: { userId_trackId: { userId: req.user.sub, trackId } }, create: { userId: req.user.sub, trackId }, update: {} });
        if (topics.length) await tx.userProgress.createMany({ data: topics, skipDuplicates: true });
        return created;
      };
      const roadmap = typeof prisma.$transaction === "function"
        ? await prisma.$transaction(persistRoadmap)
        : await persistRoadmap(prisma);
      res.status(201).json({ roadmap });
    } catch (e) { next(e); }
  });

  router.get("/roadmaps/:id", async (req, res, next) => {
    try {
      const roadmap = await prisma.userRoadmap.findFirst({
        where: { id: req.params.id, userId: req.user.sub },
        include: {
          track: {
            include: {
              stages: {
                include: { topics: { include: { skill: true, progress: { where: { userId: req.user.sub } } }, orderBy: { order: "asc" } } },
                orderBy: { order: "asc" },
              },
              skills: {
                include: { skill: { include: { prerequisites: { include: { prerequisite: true } } } } },
                orderBy: { order: "asc" },
              },
            },
          },
        },
      });
      if (!roadmap) throw new AppError("Roadmap not found.", { statusCode: 404, code: "ROADMAP_NOT_FOUND" });
      const skillIds = roadmap.track.skills.map((item) => item.skillId);
      const relevance = [
        ...(roadmap.track.familyId ? [{ families: { some: { familyId: roadmap.track.familyId } } }] : []),
        ...(skillIds.length ? [{ resourceSkills: { some: { skillId: { in: skillIds } } } }] : []),
      ];
      const resources = await prisma.resource.findMany({
        where: {
          verificationStatus: { in: VERIFIED_STATUSES },
          ...(relevance.length ? { OR: relevance } : { id: { in: [] } }),
        },
        include: { resourceSkills: { include: { skill: true } } },
        orderBy: [{ name: "asc" }, { provider: "asc" }, { id: "asc" }],
      });
      res.json({ roadmap, resources });
    } catch (e) { next(e); }
  });

  router.patch("/progress/:topicId", async (req, res, next) => {
    try {
      const { status, level } = z.object({
        status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED"]).optional(),
        level: z.number().int().min(0).max(100).optional(),
      }).refine((value) => value.status !== undefined || value.level !== undefined, "Provide a status or skill level to update.").parse(req.body);
      const topic = await prisma.roadmapTopic.findUnique({
        where: { id: req.params.topicId },
        include: { stage: { select: { trackId: true } } },
      });
      if (!topic) throw new AppError("Topic not found.", { statusCode: 404, code: "TOPIC_NOT_FOUND" });
      const ownedRoadmap = await prisma.userRoadmap.findFirst({
        where: { userId: req.user.sub, trackId: topic.stage.trackId },
        select: { id: true },
      });
      if (!ownedRoadmap) throw new AppError("Topic not found.", { statusCode: 404, code: "TOPIC_NOT_FOUND" });
      const previous = await prisma.userProgress.findUnique({ where: { userId_topicId: { userId: req.user.sub, topicId: topic.id } } });

      let progressUpdate = {};
      let createFields = {};
      if (status !== undefined) {
        const completedAt = status === "COMPLETED"
          ? (previous?.status === "COMPLETED" && previous.completedAt ? previous.completedAt : new Date())
          : null;
        progressUpdate = { status, completedAt };
        createFields = { status, completedAt };
      }
      let progress = previous;
      if (status !== undefined) {
        progress = await prisma.userProgress.upsert({
          where: { userId_topicId: { userId: req.user.sub, topicId: topic.id } },
          create: { userId: req.user.sub, skillId: topic.skillId, topicId: topic.id, ...createFields },
          update: progressUpdate,
        });
        if (previous?.status !== status) {
          await prisma.learningEvent.create({
            data: {
              userId: req.user.sub,
              skillId: topic.skillId,
              topicId: topic.id,
              fromStatus: previous?.status || null,
              toStatus: status,
            },
          });
        }
        // Reflect recent learning activity in roadmap ordering and "Updated" labels.
        await prisma.userRoadmap.updateMany({
          where: { userId: req.user.sub, trackId: topic.stage.trackId },
          data: { updatedAt: new Date() },
        });
      }
      if (level !== undefined) {
        await prisma.userSkill.upsert({
          where: { userId_skillId: { userId: req.user.sub, skillId: topic.skillId } },
          create: { userId: req.user.sub, skillId: topic.skillId, level, selfReported: true },
          // Preserve assessment-backed evidence flags when a rating is edited later.
          update: { level },
        });
      }
      res.json({ progress });
    } catch (e) { next(e); }
  });

  router.put("/skills/:skillId", async (req, res, next) => {
    try {
      const { level } = z.object({ level: z.number().int().min(0).max(100) }).parse(req.body);
      const skill = await prisma.skill.findUnique({ where: { id: req.params.skillId } });
      if (!skill) throw new AppError("Skill not found.", { statusCode: 404, code: "SKILL_NOT_FOUND" });
      const userSkill = await prisma.userSkill.upsert({
        where: { userId_skillId: { userId: req.user.sub, skillId: skill.id } },
        create: { userId: req.user.sub, skillId: skill.id, level, selfReported: true },
        // Editing the confidence slider must not erase the fact that a skill level came
        // from a scored placement assessment; only the value is updated.
        update: { level },
      });
      res.json({ userSkill });
    } catch (e) { next(e); }
  });

  return router;
}
module.exports = { createLearningRouter };
