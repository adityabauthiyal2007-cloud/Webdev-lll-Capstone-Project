const express = require("express");
const { listResidents, listPeople, createStaff } = require("../controllers/user.controller");
const authenticate = require("../middleware/authenticate");
const authorizeRole = require("../middleware/authorizeRole");
const validateBody = require("../middleware/validate");

const router = express.Router();
router.get("/residents", authenticate, authorizeRole("admin"), listResidents);
router.get("/directory", authenticate, authorizeRole("admin"), listPeople);
router.post("/staff", authenticate, authorizeRole("admin"), validateBody({
  name: { required: true, type: "string", minLength: 2, maxLength: 80 },
  email: { required: true, type: "email", maxLength: 160 },
  password: { required: true, type: "string", minLength: 8, maxLength: 72 },
  role: { required: true, enum: ["guard", "admin"] },
}), createStaff);

module.exports = router;
