const express = require("express");
const controller = require("../controllers/auth.controller");
const authenticate = require("../middleware/authenticate");
const rateLimit = require("../middleware/rateLimit");
const validateBody = require("../middleware/validate");

const router = express.Router();
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 15 });
const registerLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 8 });

router.post("/register", registerLimit, validateBody({
  name: { required: true, type: "string", minLength: 2, maxLength: 80 },
  email: { required: true, type: "email", maxLength: 160 },
  password: { required: true, type: "string", minLength: 8, maxLength: 72 },
  flatNumber: { required: true, type: "string", maxLength: 20 },
}), controller.register);

router.post("/login", loginLimit, validateBody({
  email: { required: true, type: "email", maxLength: 160 },
  password: { required: true, type: "string", minLength: 8, maxLength: 72 },
}), controller.login);

router.post("/refresh", controller.refresh);
router.post("/logout", controller.logout);
router.get("/me", authenticate, controller.me);

module.exports = router;
