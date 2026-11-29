const mongoose = require("mongoose");

const visitorPassSchema = new mongoose.Schema({
  resident: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  flatNumber: { type: String, required: true, trim: true, uppercase: true },
  visitorName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  visitorPhone: { type: String, trim: true, maxlength: 30, default: "" },
  purpose: { type: String, required: true, trim: true, minlength: 3, maxlength: 300 },
  visitAt: { type: Date, required: true, index: true },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  status: { type: String, enum: ["requested", "approved", "denied", "checked_in", "checked_out"], default: "requested", index: true },
  handledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  checkedInAt: { type: Date, default: null },
  checkedOutAt: { type: Date, default: null },
}, { timestamps: true });

visitorPassSchema.index({ status: 1, visitAt: 1 });

module.exports = mongoose.model("VisitorPass", visitorPassSchema);
