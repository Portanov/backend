const request = require("supertest");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { randomBytes } = require("crypto");
const app = require("../src/app");
const supabase = require("../src/config/supabase");

jest.setTimeout(30000);

describe("Auth API - integración con Supabase", () => {
  test("rechaza el login cuando el correo no existe", async () => {
    const email = `missing-${randomBytes(8).toString("hex")}@example.invalid`;
    const response = await request(app).post("/api/auth/login").send({
      email,
      password: "ClaveIncorrecta123",
    });

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe("Credenciales inválidas");
  });

  test("registra, autentica y permite consultar usuarios; rechaza contraseña incorrecta", async () => {
    const email = `integration-${Date.now()}-${randomBytes(8).toString("hex")}@example.com`;
    const password = "Test-Password-123!";
    let createdUserId;

    try {
      const registration = await request(app).post("/api/auth/register").send({
        name: "Integration",
        lastname: "Test",
        email,
        password,
      });

      expect(registration.statusCode).toBe(201);
      expect(Array.isArray(registration.body)).toBe(true);
      expect(registration.body).toHaveLength(1);

      const createdUser = registration.body[0];
      createdUserId = createdUser.id;
      expect(createdUserId).toBeDefined();
      expect(createdUser).toMatchObject({
        name: "Integration",
        lastname: "Test",
        email,
      });
      expect(createdUser).not.toHaveProperty("password");

      const successfulLogin = await request(app).post("/api/auth/login").send({
        email,
        password,
      });

      expect(successfulLogin.statusCode).toBe(200);
      expect(successfulLogin.body).toEqual({
        token: expect.any(String),
      });
      expect(jwt.verify(successfulLogin.body.token, process.env.JWT_SECRET)).toMatchObject({
        id: createdUserId,
        email,
      });

      const failedLogin = await request(app).post("/api/auth/login").send({
        email,
        password: "Wrong-Password-123!",
      });
      expect(failedLogin.statusCode).toBe(401);
      expect(failedLogin.body.message).toBe("Credenciales inválidas");

      const userResponse = await request(app)
        .get(`/api/users/${createdUserId}`)
        .set("Authorization", `Bearer ${successfulLogin.body.token}`);
      expect(userResponse.statusCode).toBe(200);
      expect(userResponse.body).toMatchObject({
        id: createdUserId,
        name: "Integration",
        lastname: "Test",
        email,
      });
    } finally {
      const { data: deletedUsers, error } = await supabase
        .from("users")
        .delete()
        .eq("email", email)
        .select("id");

      if (error) {
        throw new Error(`No se pudo limpiar el usuario de prueba: ${error.message}`);
      }

      if (createdUserId && (!deletedUsers || deletedUsers.length !== 1)) {
        throw new Error("No se encontró el usuario de prueba para limpiarlo.");
      }
    }
  });
});
