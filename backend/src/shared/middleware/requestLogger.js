const { randomUUID } = require("node:crypto");
const { createLogger } = require("../utils/logger");

function requestLogger({ logger = createLogger() } = {}) {
  return function logRequest(req, res, next) {
    const startedAt = process.hrtime.bigint();
    const requestId = randomUUID();
    req.requestId = requestId;
    res.setHeader("x-request-id", requestId);

    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      logger.info(
        JSON.stringify({
          event: "http_request",
          requestId,
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          durationMs: Math.round(durationMs * 100) / 100,
        }),
      );
    });

    next();
  };
}

module.exports = { requestLogger };
