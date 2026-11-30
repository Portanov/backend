require("./config/env");

const { NodeSDK } = require("@opentelemetry/sdk-node");
const { OTLPLogExporter } = require("@opentelemetry/exporter-logs-otlp-http");
const { OTLPTraceExporter } = require("@opentelemetry/exporter-trace-otlp-http");
const { ExpressInstrumentation } = require("@opentelemetry/instrumentation-express");
const { HttpInstrumentation } = require("@opentelemetry/instrumentation-http");
const { BatchLogRecordProcessor } = require("@opentelemetry/sdk-logs");

const exportersEnabled = Boolean(process.env.OTEL_EXPORTER_OTLP_ENDPOINT);

const sdk = new NodeSDK({
  serviceName: process.env.OTEL_SERVICE_NAME || "users-api",
  instrumentations: [new HttpInstrumentation(), new ExpressInstrumentation()],
  ...(exportersEnabled
    ? {
        traceExporter: new OTLPTraceExporter(),
        logRecordProcessors: [
          new BatchLogRecordProcessor(new OTLPLogExporter()),
        ],
      }
    : {}),
});

sdk.start();

module.exports = {
  shutdownTelemetry: () => sdk.shutdown(),
};
