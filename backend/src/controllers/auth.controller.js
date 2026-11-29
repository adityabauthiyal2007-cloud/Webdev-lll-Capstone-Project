const bcrypt = require("bcrypt");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { signAccessToken, createRefreshToken, verifyRefreshToken, hashToken, refreshExpiry } = require("../utils/tokens");

const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/auth",
};

function setRefreshCookie(res, token, expiresAt) {
  res.cookie("societyhub_refresh", token, { ...refreshCookieOptions, expires: expiresAt });
}

function clearRefreshCookie(res) {
  res.clearCookie("societyhub_refresh", refreshCookieOptions);
}

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, flatNumber: user.flatNumber || null };
}

async function startSession(user, res) {
  const refreshToken = createRefreshToken(user._id);
  const expiresAt = refreshExpiry();
  user.refreshSessions = user.refreshSessions.filter((session) => session.expiresAt > new Date());
  user.refreshSessions.push({ tokenHash: hashToken(refreshToken), expiresAt });
  if (user.refreshSessions.length > 10) user.refreshSessions = user.refreshSessions.slice(-10);
  await user.save();
  setRefreshCookie(res, refreshToken, expiresAt);
  return { accessToken: signAccessToken(user), user: publicUser(user) };
}

const register = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const exists = await User.exists({ email });
  if (exists) throw new ApiError(409, "An account with this email already exists");

  const password = await bcrypt.hash(req.body.password, 12);
  const user = await User.create({
    name: req.body.name.trim(),
    email,
    password,
    flatNumber: req.body.flatNumber?.trim(),
    role: "resident",
  });

  res.status(201).json({ msg: "Resident account created. Please log in." , user: publicUser(user) });
});

const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email.trim().toLowerCase() }).select("+password");
  if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
    throw new ApiError(401, "Invalid email or password");
  }
  res.json(await startSession(user, res));
});

const refresh = asyncHandler(async (req, res) => {
  const oldToken = req.cookies.societyhub_refresh;
  if (!oldToken) throw new ApiError(401, "Refresh token is missing");
  let payload;
  try {
    payload = verifyRefreshToken(oldToken);
  } catch {
    clearRefreshCookie(res);
    throw new ApiError(401, "Refresh token is invalid or expired. Please log in again.");
  }
  const tokenHash = hashToken(oldToken);
  const user = await User.findOne({
    _id: payload.sub,
    refreshSessions: { $elemMatch: { tokenHash, expiresAt: { $gt: new Date() } } },
  });
  if (!user) {
    clearRefreshCookie(res);
    throw new ApiError(401, "Refresh token is invalid or expired. Please log in again.");
  }
  user.refreshSessions = user.refreshSessions.filter((session) => session.tokenHash !== tokenHash);
  res.json(await startSession(user, res));
});

const logout = asyncHandler(async (req, res) => {
  const token = req.cookies.societyhub_refresh;
  if (token) {
    await User.updateOne(
      { "refreshSessions.tokenHash": hashToken(token) },
      { $pull: { refreshSessions: { tokenHash: hashToken(token) } } }
    );
  }
  clearRefreshCookie(res);
  res.json({ msg: "Logged out" });
});

const me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = { register, login, refresh, logout, me };
