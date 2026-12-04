const { shutdownTelemetry } = require("./instrumentation");
const bcrypt = require("bcrypt");
const supabase = require("./config/supabase");
const app = require("./app");

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en puerto ${PORT}`);
  warmUp();
});

// Evita que el primer registro pague el costo de la conexión TLS a Supabase y de bcrypt.
function warmUp() {
  Promise.all([
    bcrypt.hash("warm-up", 10),
    supabase.from("users").select("id").limit(1),
  ]).catch((error) => {
    console.error("Precalentamiento fallido:", error.message);
  });
}

function shutdown() {
  server.close((error) => {
    if (error) {
      console.error("Error al cerrar el servidor:", error);
      process.exit(1);
      return;
    }

    shutdownTelemetry()
      .then(() => process.exit(0))
      .catch((shutdownError) => {
        console.error("Error al cerrar OpenTelemetry:", shutdownError);
        process.exit(1);
      });
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
