const request = require("supertest");
const app = require("../src/app");

describe("Auth API", () => {
  test("Debe fallar login sin usuario", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email: "fake@test.com",
      password: "12345678",
    });

    expect(response.statusCode).toBe(401);
  });
});
