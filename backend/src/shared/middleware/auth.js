const jwt = require("jsonwebtoken");
const { AppError } = require("../errors/AppError");
const { resolveJwtSecret } = require("../utils/jwtSecret");

function unauthorized(message = "Sign in to continue.") {
  return new AppError(message, { statusCode: 401, code: "UNAUTHORIZED" });
}

function createAuth({ prisma, secret = process.env.JWT_SECRET } = {}) {
  const signingSecret = resolveJwtSecret(secret);

  async function authenticate(req, res, next) {
    const token = req.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return next(unauthorized());
    try {
      const payload = jwt.verify(token, signingSecret, { algorithms: ["HS256"] });
      if (!payload?.sub) return next(unauthorized("Your session is invalid or expired."));
      // Re-read the account on every authenticated request so deleted accounts and
      // role changes take effect immediately instead of trusting stale JWT claims.
      if (prisma?.user?.findUnique) {
        const user = await prisma.user.findUnique({
          where: { id: payload.sub },
          select: { id: true, role: true, name: true, email: true },
        });
        if (!user) return next(unauthorized("Your account is no longer available."));
        req.user = { sub: user.id, role: user.role, name: user.name, email: user.email };
      } else {
        req.user = payload;
      }
      return next();
    } catch (error) {
      if (error instanceof AppError) return next(error);
      if (error?.name === "PrismaClientKnownRequestError" || /^P\d{4}$/.test(String(error?.code || ""))) {
        return next(error);
      }
      return next(unauthorized("Your session is invalid or expired."));
    }
  }

  function adminOnly(req, res, next) {
    if (req.user?.role !== "ADMIN") return next(new AppError("Administrator access is required.", { statusCode: 403, code: "FORBIDDEN" }));
    return next();
  }
  return { authenticate, adminOnly };
}
module.exports = { createAuth };
