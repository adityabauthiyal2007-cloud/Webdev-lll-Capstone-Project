const mongoose = require("mongoose");

const dueSchema = new mongoose.Schema({
  resident: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  flatNumber: { type: String, required: true, trim: true, uppercase: true },
  amount: { type: Number, required: true, min: 0.01 },
  month: { type: Number, required: true, min: 1, max: 12 },
  year: { type: Number, required: true, min: 2020, max: 2100 },
  status: { type: String, enum: ["pending", "paid"], default: "pending", index: true },
  paidAt: { type: Date, default: null },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

dueSchema.index({ resident: 1, year: 1, month: 1 }, { unique: true });
dueSchema.index({ status: 1, year: -1, month: -1 });

module.exports = mongoose.model("Due", dueSchema);
