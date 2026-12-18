const { probeDatabase } = require("./health.repository");

function getLivenessStatus() {
  return { status: "ok" };
}

async function getReadinessStatus(prisma) {
  await probeDatabase(prisma);
  return {
    status: "ready",
    checks: { database: "ok" },
  };
}

module.exports = {
  getLivenessStatus,
  getReadinessStatus,
};
