const { ZodError } = require("zod");
const { AppError } = require("./AppError");

function writeError(res, req, statusCode, code, message, details) {
  return res.status(statusCode).json({
    error: {
      code,
      message,
      ...(details ? { details } : {}),
      requestId: req.requestId,
    },
  });
}

function prismaErrorResponse(error) {
  const code = String(error?.code || "");
  if (error?.name === "PrismaClientValidationError") {
    return { statusCode: 400, code: "VALIDATION_ERROR", message: "Request validation failed" };
  }
  if (error?.name === "PrismaClientInitializationError" || error?.name === "PrismaClientRustPanicError") {
    return { statusCode: 503, code: "DATABASE_UNAVAILABLE", message: "The database is temporarily unavailable." };
  }
  if (code === "P2002") {
    return { statusCode: 409, code: "CONFLICT", message: "A record with these values already exists." };
  }
  if (code === "P2003") {
    return { statusCode: 400, code: "INVALID_REFERENCE", message: "A referenced record does not exist." };
  }
  if (code === "P2025") {
    return { statusCode: 404, code: "NOT_FOUND", message: "The requested record was not found." };
  }
  if (code === "P2000" || code === "P2005" || code === "P2006" || code === "P2007" || code === "P2011" || code === "P2012" || code === "P2013") {
    return { statusCode: 400, code: "VALIDATION_ERROR", message: "Request validation failed" };
  }
  return null;
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ZodError) {
    return writeError(
      res,
      req,
      400,
      "VALIDATION_ERROR",
      "Request validation failed",
      error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  if (error instanceof SyntaxError && error.type === "entity.parse.failed") {
    return writeError(res, req, 400, "MALFORMED_JSON", "Malformed JSON request body");
  }

  if (error?.type === "entity.too.large") {
    return writeError(res, req, 413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  }

  if (error instanceof AppError) {
    return writeError(
      res,
      req,
      error.statusCode,
      error.code,
      error.statusCode < 500 ? error.message : "An unexpected error occurred",
      error.details,
    );
  }

  const prismaError = prismaErrorResponse(error);
  if (prismaError) {
    return writeError(res, req, prismaError.statusCode, prismaError.code, prismaError.message);
  }

  const statusCode = Number.isInteger(error?.statusCode) ? error.statusCode : 500;
  const safeMessage = statusCode < 500 ? error.message : "An unexpected error occurred";

  return writeError(res, req, statusCode, statusCode < 500 ? "REQUEST_ERROR" : "INTERNAL_ERROR", safeMessage);
}

module.exports = { errorHandler };
