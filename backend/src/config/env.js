const path = require("node:path");
const dotenv = require("dotenv");
const { z } = require("zod");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const defaultDevUrl =
  "postgresql://postgres:postgres@127.0.0.1:5432/techpath_dev?schema=public";
const defaultTestUrl =
  "postgresql://postgres:postgres@127.0.0.1:5432/techpath_test?schema=public";

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().min(1).default("127.0.0.1"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().url().default(defaultDevUrl),
  TEST_DATABASE_URL: z.string().url().default(defaultTestUrl),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
  DATABASE_CONNECTION_TIMEOUT_MS: z.coerce.number().int().min(1).max(120000).default(5000),
  DATABASE_IDLE_TIMEOUT_MS: z.coerce.number().int().min(1000).max(600000).default(30000),
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(10000),
});

function readEnvironment(source = process.env) {
  const result = environmentSchema.safeParse(source);

  if (!result.success) {
    const invalidKeys = result.error.issues
      .map((issue) => issue.path.join("."))
      .filter(Boolean);
    throw new Error(`Invalid environment configuration: ${[...new Set(invalidKeys)].join(", ")}`);
  }

  return result.data;
}

module.exports = {
  env: readEnvironment(),
  readEnvironment,
};
