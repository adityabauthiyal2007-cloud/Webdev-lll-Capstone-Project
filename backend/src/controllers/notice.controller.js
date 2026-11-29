const Notice = require("../models/Notice");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const listNotices = asyncHandler(async (req, res) => {
  const notices = await Notice.find().populate("createdBy", "name").sort({ pinned: -1, createdAt: -1 });
  res.json(notices);
});

const createNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.create({
    title: req.body.title,
    body: req.body.body,
    category: req.body.category,
    pinned: req.body.pinned,
    createdBy: req.user._id,
  });
  await notice.populate("createdBy", "name");
  res.status(201).json(notice);
});

const updateNotice = asyncHandler(async (req, res) => {
  const updates = {};
  for (const field of ["title", "body", "category", "pinned"]) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  if (!Object.keys(updates).length) throw new ApiError(400, "Provide at least one notice field to update");
  const notice = await Notice.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).populate("createdBy", "name");
  if (!notice) throw new ApiError(404, "Notice not found");
  res.json(notice);
});

const deleteNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findByIdAndDelete(req.params.id);
  if (!notice) throw new ApiError(404, "Notice not found");
  res.json({ msg: "Notice deleted" });
});

module.exports = { listNotices, createNotice, updateNotice, deleteNotice };
