const mongoose = require("mongoose");

const noticeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 140 },
  body: { type: String, required: true, trim: true, minlength: 5, maxlength: 10000 },
  category: { type: String, enum: ["general", "maintenance", "event", "urgent"], default: "general" },
  pinned: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

noticeSchema.index({ createdAt: -1 });
noticeSchema.index({ pinned: -1, createdAt: -1 });

module.exports = mongoose.model("Notice", noticeSchema);
