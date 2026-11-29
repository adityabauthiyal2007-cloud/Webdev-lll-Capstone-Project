const ApiError = require("../utils/ApiError");

function authorizeRole(...roles) {
  return function checkRole(req, res, next) {
    if (!req.user) return next(new ApiError(401, "Sign in to continue"));
    if (!roles.includes(req.user.role)) return next(new ApiError(403, "You do not have permission to do that"));
    next();
  };
}

module.exports = authorizeRole;
