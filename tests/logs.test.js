const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");

const previousAllowedEmails = process.env.LOGS_ALLOWED_EMAILS;
const allowedEmail = "observability-admin@example.com";
const tokenFor = (email) =>
  jwt.sign({ id: "test-user", email }, process.env.JWT_SECRET);

describe("Logs API", () => {
  beforeAll(() => {
    process.env.LOGS_ALLOWED_EMAILS = allowedEmail;
  });

  afterAll(() => {
    if (previousAllowedEmails === undefined) {
      delete process.env.LOGS_ALLOWED_EMAILS;
    } else {
      process.env.LOGS_ALLOWED_EMAILS = previousAllowedEmails;
    }
  });

  test("requires an authenticated, allowlisted user", async () => {
    const unauthenticated = await request(app).get("/api/logs");
    expect(unauthenticated.statusCode).toBe(401);

    const unauthorized = await request(app)
      .get("/api/logs")
      .set("Authorization", `Bearer ${tokenFor("user@example.com")}`);
    expect(unauthorized.statusCode).toBe(403);
  });

  test("returns recent request logs for an allowlisted user", async () => {
    const token = tokenFor(allowedEmail);
    await request(app).get("/api/health");

    const response = await request(app)
      .get("/api/logs?limit=10")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.limit).toBe(10);
    expect(response.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          method: "GET",
          path: "/api/health",
          route: "/api/health/",
          statusCode: 200,
        }),
      ]),
    );
    expect(response.body.total).toBeGreaterThan(0);
  });

  test("rejects invalid limits", async () => {
    const response = await request(app)
      .get("/api/logs?limit=101")
      .set("Authorization", `Bearer ${tokenFor(allowedEmail)}`);

    expect(response.statusCode).toBe(400);
  });
});
