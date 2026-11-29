const User = require("../models/User");
const bcrypt = require("bcrypt");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const listResidents = asyncHandler(async (req, res) => {
  const residents = await User.find({ role: "resident" }).select("name email flatNumber createdAt").sort({ flatNumber: 1 });
  res.json(residents);
});

const listPeople = asyncHandler(async (req, res) => {
  const people = await User.find({}).select("name email role flatNumber createdAt").sort({ role: 1, name: 1 });
  res.json(people);
});

const createStaff = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  if (await User.exists({ email })) throw new ApiError(409, "An account with this email already exists");
  const user = await User.create({
    name: req.body.name.trim(),
    email,
    password: await bcrypt.hash(req.body.password, 12),
    role: req.body.role,
  });
  res.status(201).json({ id: user._id, name: user.name, email: user.email, role: user.role });
});

module.exports = { listResidents, listPeople, createStaff };
