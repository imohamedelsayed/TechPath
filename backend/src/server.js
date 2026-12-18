const http = require("node:http");
const { createApp } = require("./app");
const { env } = require("./config/env");
const { createPrismaClient } = require("./config/prisma");
const { createLogger } = require("./shared/utils/logger");

async function startServer() {
  const logger = createLogger();
  const prisma = await createPrismaClient(env);
  const app = createApp({ prisma, logger });
  const server = http.createServer(app);

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(env.PORT, env.HOST, resolve);
  });

  logger.info("server_started", { host: env.HOST, port: env.PORT });

  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;

    logger.info("shutdown_started", { signal });
    const timeout = setTimeout(() => {
      server.closeAllConnections?.();
      process.exit(1);
    }, env.SHUTDOWN_TIMEOUT_MS);
    timeout.unref();

    server.close(async (error) => {
      try {
        await prisma.$disconnect();
      } catch {
        process.exitCode = 1;
      } finally {
        clearTimeout(timeout);
        if (error) process.exitCode = 1;
      }
    });
  }

  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));

  return { app, server, prisma };
}

if (require.main === module) {
  startServer().catch((error) => {
    createLogger().error("server_start_failed", { errorName: error.name });
    process.exitCode = 1;
  });
}

module.exports = { startServer };
