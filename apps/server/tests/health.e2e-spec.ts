import { TestApp, createTestApp } from "./utils/test-app.js";

describe("HealthController (e2e)", () => {
  let ctx: TestApp;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("GET /server/health - returns ok when the database responds", async () => {
    ctx.prisma.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);

    const res = await ctx.app.inject({ method: "GET", url: "/server/health" });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok", database: "up" });
  });

  it("GET /server/health - returns 503 when the database query fails", async () => {
    ctx.prisma.$queryRaw.mockRejectedValue(new Error("connection refused"));

    const res = await ctx.app.inject({ method: "GET", url: "/server/health" });

    expect(res.statusCode).toBe(503);
    expect(res.json()).toMatchObject({ status: "error", database: "down" });
  });
});
