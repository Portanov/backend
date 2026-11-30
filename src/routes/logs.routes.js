const router = require("express").Router();

const verifyToken = require("../middleware/auth.middleware");
const { getRecentLogs } = require("../services/log.service");

const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 100;
router.use(verifyToken, (req, res, next) => {
  const email = req.user.email?.toLowerCase();
  const allowedEmails = (process.env.LOGS_ALLOWED_EMAILS || "")
    .split(",")
    .map((allowedEmail) => allowedEmail.trim().toLowerCase());

  if (!email || !allowedEmails.includes(email)) {
    return res.status(403).json({ message: "Acceso a logs no autorizado" });
  }

  next();
});

router.get("/", (req, res) => {
  let limit = DEFAULT_LIMIT;
  const rawLimit = req.query.limit;

  if (rawLimit !== undefined) {
    const parsedLimit = Number(rawLimit);

    if (
      typeof rawLimit !== "string" ||
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > MAX_LIMIT
    ) {
      return res.status(400).json({
        message: `limit debe ser un entero entre 1 y ${MAX_LIMIT}`,
      });
    }

    limit = parsedLimit;
  }

  const result = getRecentLogs(limit);
  res.json({ ...result, limit });
});

module.exports = router;
