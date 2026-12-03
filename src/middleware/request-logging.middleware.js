const { metrics } = require("@opentelemetry/api");
const { recordRequest } = require("../services/log.service");

const meter = metrics.getMeter("users-api");
const requestCount = meter.createCounter("users_api_http_requests", {
  description: "Completed HTTP requests",
});
const requestDuration = meter.createHistogram(
  "users_api_http_request_duration",
  {
    description: "HTTP request duration",
    unit: "s",
  },
);

module.exports = (req, res, next) => {
  const startedAt = process.hrtime.bigint();
  const path = req.originalUrl.split("?")[0];

  res.once("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const route = req.route ? `${req.baseUrl}${req.route.path}` : "unmatched";
    const attributes = {
      "http.request.method": req.method,
      "http.route": route,
      "http.response.status_code": res.statusCode,
    };

    recordRequest({
      timestamp: new Date().toISOString(),
      method: req.method,
      path,
      route,
      statusCode: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    });

    requestCount.add(1, attributes);
    requestDuration.record(durationMs / 1000, attributes);
  });

  next();
};
