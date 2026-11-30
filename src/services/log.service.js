const { SeverityNumber, logs } = require("@opentelemetry/api");

const MAX_STORED_LOGS = 250;
const recentLogs = [];
const logger = logs.getLogger("users-api");

function recordRequest(entry) {
  recentLogs.push(entry);

  if (recentLogs.length > MAX_STORED_LOGS) {
    recentLogs.shift();
  }

  const isError = entry.statusCode >= 500;
  const severity = isError ? "ERROR" : "INFO";

  logger.emit({
    severityNumber: isError ? SeverityNumber.ERROR : SeverityNumber.INFO,
    severityText: severity,
    body: "HTTP request completed",
    attributes: entry,
  });

  const writeLog = isError ? console.error : console.log;
  writeLog(JSON.stringify({ severity, ...entry }));
}

function getRecentLogs(limit) {
  return {
    items: recentLogs.slice(-limit).reverse(),
    total: recentLogs.length,
  };
}

module.exports = { getRecentLogs, recordRequest };
