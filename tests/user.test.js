const request = require("supertest");
const app = require("../src/app");

describe("Users API", () => {
  test("Debe rechazar acceso sin token", async () => {
    const response = await request(app).get("/api/users");

    expect(response.statusCode).toBe(401);
  });
});
