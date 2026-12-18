const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { AppError } = require("../../shared/errors/AppError");
const { resolveJwtSecret } = require("../../shared/utils/jwtSecret");

function createAuthService({ prisma, secret = process.env.JWT_SECRET }) {
  const signingSecret = resolveJwtSecret(secret);
  const publicUser = ({ passwordHash, ...user }) => user;
  async function register({ name, email, password }) {
    if (Buffer.byteLength(password, "utf8") > 72) throw new AppError("Password must be 72 bytes or fewer.", { statusCode: 400, code: "VALIDATION_ERROR" });
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) throw new AppError("An account with this email already exists.", { statusCode: 409, code: "EMAIL_IN_USE" });
    const user = await prisma.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 12), preferences: { create: {} } } });
    const token = jwt.sign({ sub: user.id, role: user.role, name: user.name, email: user.email }, signingSecret, { algorithm: "HS256", expiresIn: "12h" });
    return { user: publicUser(user), token };
  }
  async function login({ email, password }) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new AppError("Email or password is incorrect.", { statusCode: 401, code: "INVALID_CREDENTIALS" });
    const token = jwt.sign({ sub: user.id, role: user.role, name: user.name, email: user.email }, signingSecret, { algorithm: "HS256", expiresIn: "12h" });
    return { user: publicUser(user), token };
  }
  return { register, login };
}
module.exports = { createAuthService };
