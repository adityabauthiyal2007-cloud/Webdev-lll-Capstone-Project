const express = require("express");
const { adminSummary } = require("../controllers/report.controller");
const authenticate = require("../middleware/authenticate");
const authorizeRole = require("../middleware/authorizeRole");

const router = express.Router();
router.get("/admin-summary", authenticate, authorizeRole("admin"), adminSummary);

module.exports = router;
