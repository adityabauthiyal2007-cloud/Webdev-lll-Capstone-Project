const express = require("express");
const controller = require("../controllers/complaint.controller");
const authenticate = require("../middleware/authenticate");
const authorizeRole = require("../middleware/authorizeRole");
const validateBody = require("../middleware/validate");

const router = express.Router();
router.use(authenticate);
router.get("/", controller.listComplaints);
router.post("/", authorizeRole("resident"), validateBody({
  title: { required: true, type: "string", minLength: 4, maxLength: 140 },
  description: { required: true, type: "string", minLength: 10, maxLength: 5000 },
  category: { required: true, enum: ["plumbing", "electrical", "security", "cleanliness", "noise", "other"] },
}), controller.createComplaint);
router.patch("/:id/status", authorizeRole("guard", "admin"), validateBody({
  status: { required: true, enum: ["open", "in_progress", "resolved", "rejected"] },
  staffNote: { type: "string", maxLength: 2000 },
}), controller.updateComplaint);

module.exports = router;
