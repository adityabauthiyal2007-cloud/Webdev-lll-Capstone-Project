const express = require("express");
const controller = require("../controllers/notice.controller");
const authenticate = require("../middleware/authenticate");
const authorizeRole = require("../middleware/authorizeRole");
const validateBody = require("../middleware/validate");

const router = express.Router();
router.use(authenticate);
router.get("/", controller.listNotices);
router.post("/", authorizeRole("admin"), validateBody({
  title: { required: true, type: "string", minLength: 3, maxLength: 140 },
  body: { required: true, type: "string", minLength: 5, maxLength: 10000 },
  category: { enum: ["general", "maintenance", "event", "urgent"] },
}), controller.createNotice);
router.patch("/:id", authorizeRole("admin"), validateBody({
  title: { type: "string", minLength: 3, maxLength: 140 },
  body: { type: "string", minLength: 5, maxLength: 10000 },
  category: { enum: ["general", "maintenance", "event", "urgent"] },
  pinned: { type: "boolean" },
}), controller.updateNotice);
router.delete("/:id", authorizeRole("admin"), controller.deleteNotice);

module.exports = router;
