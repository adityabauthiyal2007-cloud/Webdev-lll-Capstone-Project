const VisitorPass = require("../models/VisitorPass");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const createVisitorCode = require("../utils/visitorCode");

const createPass = asyncHandler(async (req, res) => {
  if (new Date(req.body.visitAt) <= new Date()) throw new ApiError(400, "Visit time must be in the future");
  const pass = await VisitorPass.create({
    resident: req.user._id,
    flatNumber: req.user.flatNumber,
    visitorName: req.body.visitorName,
    visitorPhone: req.body.visitorPhone,
    purpose: req.body.purpose,
    visitAt: req.body.visitAt,
    code: createVisitorCode(),
  });
  res.status(201).json(pass);
});

const listPasses = asyncHandler(async (req, res) => {
  const filter = req.user.role === "resident" ? { resident: req.user._id } : {};
  if (req.query.status) filter.status = req.query.status;
  const passes = await VisitorPass.find(filter)
    .populate("resident", "name email flatNumber")
    .populate("handledBy", "name role")
    .sort({ visitAt: -1 });
  res.json(passes);
});

const updatePassStatus = asyncHandler(async (req, res) => {
  const pass = await VisitorPass.findById(req.params.id);
  if (!pass) throw new ApiError(404, "Visitor pass not found");

  const nextStatus = req.body.status;
  const validNext = {
    requested: ["approved", "denied"],
    approved: ["checked_in", "denied"],
    checked_in: ["checked_out"],
    denied: [],
    checked_out: [],
  };
  if (!validNext[pass.status]?.includes(nextStatus)) {
    throw new ApiError(409, `Cannot change a ${pass.status} pass to ${nextStatus}`);
  }

  pass.status = nextStatus;
  pass.handledBy = req.user._id;
  if (nextStatus === "checked_in") pass.checkedInAt = new Date();
  if (nextStatus === "checked_out") pass.checkedOutAt = new Date();
  await pass.save();
  await pass.populate("resident", "name email flatNumber");
  await pass.populate("handledBy", "name role");
  res.json(pass);
});

const verifyPassCode = asyncHandler(async (req, res) => {
  const pass = await VisitorPass.findOne({ code: req.body.code.trim().toUpperCase() })
    .populate("resident", "name flatNumber");
  if (!pass) throw new ApiError(404, "Visitor pass code not found");
  res.json({ valid: ["approved", "checked_in"].includes(pass.status), pass });
});

module.exports = { createPass, listPasses, updatePassStatus, verifyPassCode };
