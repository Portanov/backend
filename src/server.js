const { shutdownTelemetry } = require("./instrumentation");
const app = require("./app");

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en puerto ${PORT}`);
});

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
