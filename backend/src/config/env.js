const ApiError = require("../utils/ApiError");

function validateEnv() {
  const missing = ["MONGO_URI", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"]
    .filter((key) => !process.env[key] || process.env[key].startsWith("replace_with_"));
  if (missing.length) throw new ApiError(500, `Configure these backend environment values: ${missing.join(", ")}`);
  if (process.env.JWT_ACCESS_SECRET.length < 32 || process.env.JWT_REFRESH_SECRET.length < 32) {
    throw new ApiError(500, "JWT secrets must each be at least 32 characters");
  }
}

module.exports = validateEnv;
