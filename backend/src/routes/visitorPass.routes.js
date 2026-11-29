const express = require("express");
const controller = require("../controllers/visitorPass.controller");
const authenticate = require("../middleware/authenticate");
const authorizeRole = require("../middleware/authorizeRole");
const validateBody = require("../middleware/validate");

const router = express.Router();
router.use(authenticate);
router.get("/", controller.listPasses);
router.post("/", authorizeRole("resident"), validateBody({
  visitorName: { required: true, type: "string", minLength: 2, maxLength: 100 },
  visitorPhone: { type: "string", maxLength: 30 },
  purpose: { required: true, type: "string", minLength: 3, maxLength: 300 },
  visitAt: { required: true, type: "date" },
}), controller.createPass);
router.post("/verify", authorizeRole("guard", "admin"), validateBody({
  code: { required: true, type: "string", minLength: 6, maxLength: 20 },
}), controller.verifyPassCode);
router.patch("/:id/status", authorizeRole("guard", "admin"), validateBody({
  status: { required: true, enum: ["approved", "denied", "checked_in", "checked_out"] },
}), controller.updatePassStatus);

module.exports = router;
