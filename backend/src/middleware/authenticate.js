const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new ApiError(401, "Sign in to continue");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET, { issuer: "societyhub" });
  } catch {
    throw new ApiError(401, "Access token is invalid or expired");
  }

  const user = await User.findById(payload.sub).select("name email role flatNumber");
  if (!user) throw new ApiError(401, "Account no longer exists");
  req.user = user;
  next();
});

module.exports = authenticate;
