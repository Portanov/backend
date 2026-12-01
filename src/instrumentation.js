require("./config/env");

const { NodeSDK } = require("@opentelemetry/sdk-node");
const { OTLPLogExporter } = require("@opentelemetry/exporter-logs-otlp-http");
const { OTLPMetricExporter } = require("@opentelemetry/exporter-metrics-otlp-http");
const { OTLPTraceExporter } = require("@opentelemetry/exporter-trace-otlp-http");
const { ExpressInstrumentation } = require("@opentelemetry/instrumentation-express");
const { HttpInstrumentation } = require("@opentelemetry/instrumentation-http");
const { BatchLogRecordProcessor } = require("@opentelemetry/sdk-logs");
const { PeriodicExportingMetricReader } = require("@opentelemetry/sdk-metrics");

const exportersEnabled = Boolean(process.env.OTEL_EXPORTER_OTLP_ENDPOINT);

const sdk = new NodeSDK({
  serviceName: process.env.OTEL_SERVICE_NAME || "users-api",
  instrumentations: [new HttpInstrumentation(), new ExpressInstrumentation()],
  ...(exportersEnabled
    ? {
        traceExporter: new OTLPTraceExporter(),
        metricReaders: [
          new PeriodicExportingMetricReader({
            exporter: new OTLPMetricExporter(),
            exportIntervalMillis: 10000,
          }),
        ],
        logRecordProcessors: [
          new BatchLogRecordProcessor({ exporter: new OTLPLogExporter() }),
        ],
      }
    : {}),
});

sdk.start();

module.exports = {
  shutdownTelemetry: () => sdk.shutdown(),
};
