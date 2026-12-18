const request = require("supertest");
const { createApp } = require("../../../app");
const { getLivenessStatus, getReadinessStatus } = require("../health.service");

const quietLogger = { info: jest.fn(), error: jest.fn() };

describe("health module", () => {
  test("service returns liveness status without database access", () => {
    expect(getLivenessStatus()).toEqual({ status: "ok" });
  });

  test("service rejects readiness when database client is missing", async () => {
    await expect(getReadinessStatus(null)).rejects.toThrow("Database client is unavailable");
  });

  test("GET /api/v1/health/live does not require a database", async () => {
    const app = createApp({ logger: quietLogger });

    const response = await request(app).get("/api/v1/health/live");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
    expect(response.headers["x-request-id"]).toEqual(expect.any(String));
  });

  test("GET /api/v1/health/ready succeeds after a database probe succeeds", async () => {
    const prisma = { $queryRaw: jest.fn().mockResolvedValue([{ result: 1 }]) };
    const app = createApp({ prisma, logger: quietLogger });

    const response = await request(app).get("/api/v1/health/ready");

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ready", checks: { database: "ok" } });
  });

  test("GET /api/v1/health/ready reports unavailable when the database probe fails", async () => {
    const prisma = { $queryRaw: jest.fn().mockRejectedValue(new Error("connection refused")) };
    const app = createApp({ prisma, logger: quietLogger });

    const response = await request(app).get("/api/v1/health/ready");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: "not_ready",
      checks: { database: "unavailable" },
    });
    expect(JSON.stringify(response.body)).not.toContain("connection refused");
  });

  test("unknown routes return the centralized 404 response", async () => {
    const app = createApp({ logger: quietLogger });

    const response = await request(app).get("/api/v1/not-a-route");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});
