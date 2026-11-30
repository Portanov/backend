const request = require("supertest");
const app = require("../src/app");

describe("Health API", () => {
  test("Debe confirmar que la API está disponible", async () => {
    const response = await request(app).get("/api/health");

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.message).toBe("API funcionando correctamente");
    expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
  });
});
