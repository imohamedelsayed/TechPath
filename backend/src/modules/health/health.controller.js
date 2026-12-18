const { getLivenessStatus, getReadinessStatus } = require("./health.service");

function createHealthController({ prisma } = {}) {
  function getLive(_req, res) {
    res.status(200).json(getLivenessStatus());
  }

  async function getReady(_req, res) {
    try {
      const readiness = await getReadinessStatus(prisma);
      return res.status(200).json(readiness);
    } catch {
      return res.status(503).json({
        status: "not_ready",
        checks: { database: "unavailable" },
      });
    }
  }

  return {
    getLive,
    getReady,
  };
}

module.exports = { createHealthController };
