const express = require("express");
const { validateRequest } = require("../../shared/middleware/validateRequest");
const { createHealthController } = require("./health.controller");
const { healthProbeQuerySchema } = require("./health.validation");

function createHealthRouter({ prisma } = {}) {
  const router = express.Router();
  const controller = createHealthController({ prisma });
  const validateProbe = validateRequest({ query: healthProbeQuerySchema });

  router.get("/live", validateProbe, controller.getLive);
  router.get("/ready", validateProbe, controller.getReady);

  return router;
}

module.exports = { createHealthRouter };
