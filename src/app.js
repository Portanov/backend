require("./config/env");

const express = require("express");
const cors = require("cors");
const path = require("path");

const authRoutes = require("./routes/auth.routes");
const healthRoutes = require("./routes/health.routes");
const logsRoutes = require("./routes/logs.routes");
const userRoutes = require("./routes/user.routes");
const requestLogging = require("./middleware/request-logging.middleware");

const app = express();

app.use(cors());
app.use(requestLogging);
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.use("/api/auth", authRoutes);
app.use("/api/health", healthRoutes);
app.use("/api/logs", logsRoutes);
app.use("/api/users", userRoutes);

module.exports = app;
