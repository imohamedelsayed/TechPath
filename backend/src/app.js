const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");
const { errorHandler } = require("./shared/errors/errorHandler");
const { notFoundHandler } = require("./shared/middleware/notFound");
const { requestLogger } = require("./shared/middleware/requestLogger");
const { createHealthRouter } = require("./modules/health/health.routes");
const { createAuthRouter } = require("./modules/auth/auth.routes");
const { createTracksRouter } = require("./modules/tracks/tracks.routes");
const { createLearningRouter } = require("./modules/learning/learning.routes");
const { createResourcesRouter } = require("./modules/resources/resources.routes");
const { createAssessmentsRouter } = require("./modules/assessments/assessments.routes");

function createApp({ prisma, logger } = {}) {
  const app = express();
  const apiV1 = express.Router();

  app.disable("x-powered-by");
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://127.0.0.1:5173,http://localhost:5173").split(",").map((origin) => origin.trim());
  app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)), credentials: true }));
  app.use(requestLogger({ logger }));
  app.use(express.json({ limit: "100kb" }));

  apiV1.use("/health", createHealthRouter({ prisma }));
  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false });
  // Throttle credential endpoints only; authenticated session/profile reads should not
  // consume the login allowance and lock users out during normal navigation.
  apiV1.use("/auth/login", authLimiter);
  apiV1.use("/auth/register", authLimiter);
  apiV1.use("/auth", createAuthRouter({ prisma }));
  apiV1.use("/tracks", createTracksRouter({ prisma }));
  apiV1.use("/resources", createResourcesRouter({ prisma }));
  apiV1.use("/learning", createLearningRouter({ prisma }));
  apiV1.use("/assessments", createAssessmentsRouter({ prisma }));
  app.use("/api/v1", apiV1);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
