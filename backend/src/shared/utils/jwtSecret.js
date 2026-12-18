const DEVELOPMENT_JWT_SECRET = "local-development-secret-change-before-deploy";

function resolveJwtSecret(secret = process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === "production" && (!secret || Buffer.byteLength(secret, "utf8") < 32)) {
    throw new Error("JWT_SECRET must contain at least 32 bytes in production.");
  }
  return secret || DEVELOPMENT_JWT_SECRET;
}

module.exports = { DEVELOPMENT_JWT_SECRET, resolveJwtSecret };
