const { recordRequest } = require("../services/log.service");

module.exports = (req, res, next) => {
  const startedAt = process.hrtime.bigint();
  const path = req.originalUrl.split("?")[0];

  res.once("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;

    recordRequest({
      timestamp: new Date().toISOString(),
      method: req.method,
      path,
      statusCode: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    });
  });

  next();
};
