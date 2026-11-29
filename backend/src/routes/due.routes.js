const express = require("express");
const controller = require("../controllers/due.controller");
const authenticate = require("../middleware/authenticate");
const authorizeRole = require("../middleware/authorizeRole");
const validateBody = require("../middleware/validate");

const router = express.Router();
router.use(authenticate);
router.get("/", authorizeRole("resident", "admin"), controller.listDues);
router.post("/", authorizeRole("admin"), validateBody({
  residentId: { required: true, type: "string" },
  amount: { required: true, type: "number", min: 0.01 },
  month: { required: true, type: "number", min: 1, max: 12 },
  year: { required: true, type: "number", min: 2020, max: 2100 },
}), controller.createDue);
router.patch("/:id/status", authorizeRole("admin"), validateBody({
  status: { required: true, enum: ["pending", "paid"] },
}), controller.updateDue);

module.exports = router;
