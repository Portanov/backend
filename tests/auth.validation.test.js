const request = require("supertest");
const app = require("../src/app");

describe("Auth API - validación de entrada", () => {
  test("rechaza un registro sin cuerpo", async () => {
    const response = await request(app).post("/api/auth/register");

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toMatch(/obligatorios/);
  });

  test("rechaza un correo inválido", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "Ana",
      lastname: "Pérez",
      email: "no-es-un-correo",
      password: "Clave-Segura-123",
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Correo electrónico inválido");
  });

  test("rechaza una contraseña corta", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "Ana",
      lastname: "Pérez",
      email: "ana@example.com",
      password: "corta",
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toMatch(/al menos 8 caracteres/);
  });

  test("rechaza un login sin credenciales", async () => {
    const response = await request(app).post("/api/auth/login");

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toMatch(/obligatorios/);
  });
});
