const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");

function signAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_TTL || "15m", issuer: "societyhub" }
  );
}

function createRefreshToken(userId) {
  const days = Number(process.env.REFRESH_TOKEN_DAYS || 30);
  const tokenId = crypto.randomUUID();
  return jwt.sign(
    { jti: tokenId },
    process.env.JWT_REFRESH_SECRET,
    { subject: userId.toString(), expiresIn: `${days}d`, issuer: "societyhub-refresh" }
  );
}

function verifyRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET, { issuer: "societyhub-refresh" });
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function refreshExpiry() {
  const days = Number(process.env.REFRESH_TOKEN_DAYS || 30);
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

module.exports = { signAccessToken, createRefreshToken, verifyRefreshToken, hashToken, refreshExpiry };
