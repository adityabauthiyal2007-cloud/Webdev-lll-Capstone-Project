const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema({
  resident: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  flatNumber: { type: String, required: true, trim: true, uppercase: true },
  title: { type: String, required: true, trim: true, minlength: 4, maxlength: 140 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
  category: { type: String, enum: ["plumbing", "electrical", "security", "cleanliness", "noise", "other"], required: true },
  status: { type: String, enum: ["open", "in_progress", "resolved", "rejected"], default: "open", index: true },
  staffNote: { type: String, trim: true, maxlength: 2000, default: "" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

complaintSchema.index({ resident: 1, createdAt: -1 });
complaintSchema.index({ status: 1, category: 1, createdAt: -1 });

module.exports = mongoose.model("Complaint", complaintSchema);
