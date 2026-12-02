const router = require("express").Router();

router.get("/", (req, res) => {
  res.json({
    status: "ok",
    message: "API funcionando correctamente",
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
