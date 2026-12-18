const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient, Prisma } = require("../src/generated/prisma/client.cjs");
const { createPrismaClient } = require("../src/config/prisma");

function findFiles(dir, extension) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...findFiles(fullPath, extension));
    } else if (entry.isFile() && entry.name.endsWith(extension)) {
      found.push(fullPath);
    }
  }
  return found;
}

describe("Prisma 7.10.1 CommonJS compatibility", () => {
  test("compiles generated output to .cjs with no remaining .cts files", () => {
    const generatedDir = path.resolve(__dirname, "../src/generated/prisma");
    expect(findFiles(generatedDir, ".cts")).toEqual([]);
    expect(findFiles(generatedDir, ".cjs").length).toBeGreaterThan(0);
  });

  test("loads the generated .cjs client and Prisma namespace from CommonJS", () => {
    expect(typeof PrismaClient).toBe("function");
    expect(typeof Prisma.sql).toBe("function");
    expect(() =>
      require.resolve("@prisma/client/runtime/query_compiler_fast_bg.postgresql.js"),
    ).not.toThrow();
    expect(() =>
      require.resolve("@prisma/client/runtime/query_compiler_fast_bg.postgresql.wasm-base64.js"),
    ).not.toThrow();
  });

  test("constructs the generated client with the PostgreSQL adapter", async () => {
    const client = await createPrismaClient({
      DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:5432/techpath_dev?schema=public",
      DATABASE_POOL_MAX: 2,
      DATABASE_CONNECTION_TIMEOUT_MS: 1000,
      DATABASE_IDLE_TIMEOUT_MS: 1000,
    });

    expect(typeof client.$queryRaw).toBe("function");
    expect(typeof client.$disconnect).toBe("function");
    await client.$disconnect();
  });
});
