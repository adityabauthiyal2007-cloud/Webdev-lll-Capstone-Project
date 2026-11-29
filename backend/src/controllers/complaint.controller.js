const Complaint = require("../models/Complaint");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const createComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.create({
    ...req.body,
    resident: req.user._id,
    flatNumber: req.user.flatNumber,
  });
  res.status(201).json(complaint);
});

const listComplaints = asyncHandler(async (req, res) => {
  const filter = req.user.role === "resident" ? { resident: req.user._id } : {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;
  const complaints = await Complaint.find(filter)
    .populate("resident", "name email flatNumber")
    .populate("updatedBy", "name role")
    .sort({ createdAt: -1 });
  res.json(complaints);
});

const updateComplaint = asyncHandler(async (req, res) => {
  const { status, staffNote } = req.body;
  const updates = { status, updatedBy: req.user._id };
  if (staffNote !== undefined) updates.staffNote = staffNote;
  const complaint = await Complaint.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true })
    .populate("resident", "name email flatNumber")
    .populate("updatedBy", "name role");
  if (!complaint) throw new ApiError(404, "Complaint not found");
  res.json(complaint);
});

module.exports = { createComplaint, listComplaints, updateComplaint };
