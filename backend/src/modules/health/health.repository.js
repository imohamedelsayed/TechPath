async function probeDatabase(prisma) {
  if (!prisma || typeof prisma.$queryRaw !== "function") {
    throw new Error("Database client is unavailable");
  }

  await prisma.$queryRaw`SELECT 1`;
}

module.exports = { probeDatabase };
