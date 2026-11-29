const mongoose = require("mongoose");

const refreshSessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 160 },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ["resident", "guard", "admin"], default: "resident", required: true },
  flatNumber: {
    type: String,
    trim: true,
    uppercase: true,
    maxlength: 20,
    required() { return this.role === "resident"; },
  },
  refreshSessions: { type: [refreshSessionSchema], default: [] },
}, { timestamps: true });

userSchema.index({ role: 1, flatNumber: 1 });

module.exports = mongoose.model("User", userSchema);
