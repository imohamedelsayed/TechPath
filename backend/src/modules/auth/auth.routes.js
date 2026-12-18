const express = require("express");
const { z } = require("zod");
const { createAuthService } = require("./auth.service");
const { createAuth } = require("../../shared/middleware/auth");
const { AppError } = require("../../shared/errors/AppError");
const bcrypt = require("bcryptjs");

const passwordSchema = z.string().min(10).max(72).refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must be 72 bytes or fewer.");
const credentials = z.object({ email: z.string().email().max(254).transform((v) => v.toLowerCase()), password: passwordSchema });

function createAuthRouter({ prisma }) {
  const router = express.Router();
  const service = createAuthService({ prisma });
  const { authenticate } = createAuth({ prisma });

  router.post("/register", async (req, res, next) => {
    try {
      const input = z.object({ name: z.string().trim().min(2).max(80), ...credentials.shape }).parse(req.body);
      res.status(201).json(await service.register(input));
    } catch (error) { next(error); }
  });

  router.post("/login", async (req, res, next) => {
    try {
      res.json(await service.login(credentials.parse(req.body)));
    } catch (error) { next(error); }
  });

  router.post("/logout", authenticate, (req, res) => res.status(204).end());

  router.patch("/profile", authenticate, async (req, res, next) => {
    try {
      const body = z.object({
        name: z.string().trim().min(2).max(80).optional(),
        email: z.string().email().max(254).transform((v) => v.toLowerCase()).optional(),
      }).refine((v) => Object.keys(v).length > 0, "Provide a name or email to update.").parse(req.body);
      if (body.email) {
        const exists = await prisma.user.findUnique({ where: { email: body.email } });
        if (exists && exists.id !== req.user.sub) throw new AppError("An account with this email already exists.", { statusCode: 409, code: "EMAIL_IN_USE" });
      }
      const user = await prisma.user.update({ where: { id: req.user.sub }, data: body });
      const { passwordHash, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch (error) { next(error); }
  });

  router.patch("/password", authenticate, async (req, res, next) => {
    try {
      const body = z.object({
        currentPassword: z.string().min(1).max(72).refine((value) => Buffer.byteLength(value, "utf8") <= 72),
        newPassword: passwordSchema,
      }).parse(req.body);
      const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
      if (!user || !(await bcrypt.compare(body.currentPassword, user.passwordHash))) {
        throw new AppError("Current password is incorrect.", { statusCode: 401, code: "INVALID_CREDENTIALS" });
      }
      await prisma.user.update({ where: { id: req.user.sub }, data: { passwordHash: await bcrypt.hash(body.newPassword, 12) } });
      res.status(204).end();
    } catch (error) { next(error); }
  });

  router.get("/me", authenticate, async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.sub },
        include: { preferences: { include: { tracks: { include: { track: true } } } } },
      });
      if (!user) throw new AppError("Account not found.", { statusCode: 404, code: "ACCOUNT_NOT_FOUND" });
      const { passwordHash, ...safeUser } = user;
      res.json({ user: safeUser });
    } catch (error) { next(error); }
  });

  router.patch("/preferences", authenticate, async (req, res, next) => {
    try {
      const body = z.object({
        interests: z.array(z.string().max(50)).max(20).optional(),
        experienceLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
        weeklyHours: z.number().int().min(1).max(60).optional(),
        goalNote: z.string().max(500).nullable().optional(),
        careerGoal: z.string().max(160).nullable().optional(),
        background: z.string().max(1000).nullable().optional(),
        preferredLanguage: z.string().max(40).optional(),
        preferredResourceTypes: z.array(z.enum(["BOOK", "VIDEO", "COURSE", "DOCUMENTATION", "INTERACTIVE", "PRACTICE", "PROJECT", "ARTICLE", "CERTIFICATION"])).max(9).optional(),
        preferredPricing: z.array(z.enum(["FREE", "FREEMIUM", "PAID", "UNKNOWN"])).max(4).optional(),
        selectedTrackIds: z.array(z.string().min(1)).max(20).optional(),
      }).parse(req.body);
      const { selectedTrackIds, ...values } = body;

      let trackIds;
      if (selectedTrackIds !== undefined) {
        trackIds = [...new Set(selectedTrackIds)];
        if (trackIds.length) {
          const existingTracks = await prisma.track.findMany({ where: { id: { in: trackIds } }, select: { id: true } });
          const existingIds = new Set(existingTracks.map((item) => item.id));
          const missingTrackIds = trackIds.filter((trackId) => !existingIds.has(trackId));
          if (missingTrackIds.length) {
            throw new AppError("One or more selected learning tracks are unavailable.", {
              statusCode: 400,
              code: "INVALID_TRACK_SELECTION",
              details: { missingTrackIds },
            });
          }
        }
      }

      const tracks = trackIds === undefined ? {} : { tracks: { deleteMany: {}, create: trackIds.map((trackId) => ({ trackId })) } };
      const preferences = await prisma.userPreferences.upsert({
        where: { userId: req.user.sub },
        create: {
          userId: req.user.sub,
          ...values,
          ...(trackIds === undefined ? {} : { tracks: { create: trackIds.map((trackId) => ({ trackId })) } }),
        },
        update: { ...values, ...tracks },
      });
      res.json({ preferences });
    } catch (error) { next(error); }
  });

  return router;
}
module.exports = { createAuthRouter };
