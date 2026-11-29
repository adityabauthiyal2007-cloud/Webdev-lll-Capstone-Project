const mongoose = require("mongoose");
const Due = require("../models/Due");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const listDues = asyncHandler(async (req, res) => {
  const filter = req.user.role === "resident" ? { resident: req.user._id } : {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.year) filter.year = Number(req.query.year);
  const dues = await Due.find(filter).populate("resident", "name email flatNumber").populate("recordedBy", "name").sort({ year: -1, month: -1 });
  res.json(dues);
});

const createDue = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.body.residentId)) throw new ApiError(400, "residentId is invalid");
  const resident = await User.findOne({ _id: req.body.residentId, role: "resident" });
  if (!resident) throw new ApiError(404, "Resident not found");
  const due = await Due.create({
    resident: resident._id,
    flatNumber: resident.flatNumber,
    amount: req.body.amount,
    month: req.body.month,
    year: req.body.year,
    recordedBy: req.user._id,
  });
  await due.populate("resident", "name email flatNumber");
  res.status(201).json(due);
});

const updateDue = asyncHandler(async (req, res) => {
  const updates = { status: req.body.status };
  updates.paidAt = req.body.status === "paid" ? new Date() : null;
  const due = await Due.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
    .populate("resident", "name email flatNumber")
    .populate("recordedBy", "name");
  if (!due) throw new ApiError(404, "Maintenance due not found");
  res.json(due);
});

module.exports = { listDues, createDue, updateDue };
