const request = require("supertest");
const app = require("../src/app");

describe("Users API", () => {
  test("Debe rechazar acceso sin token", async () => {
    const response = await request(app).get("/api/users");

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe("Token requerido");
  });

  test("Debe rechazar un token inválido", async () => {
    const response = await request(app)
      .get("/api/users")
      .set("Authorization", "Bearer token-invalido");

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe("Token inválido");
  });
});
