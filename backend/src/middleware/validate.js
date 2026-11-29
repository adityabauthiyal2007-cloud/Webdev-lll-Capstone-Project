const ApiError = require("../utils/ApiError");

function validateBody(rules) {
  return function validateRequest(req, res, next) {
    const errors = [];
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) req.body = {};
    for (const [field, rule] of Object.entries(rules)) {
      const value = req.body[field];
      if (rule.required && (value === undefined || value === null || String(value).trim() === "")) {
        errors.push(`${field} is required`);
        continue;
      }
      if (value === undefined || value === null || value === "") continue;
      if (rule.type === "string" && typeof value !== "string") errors.push(`${field} must be text`);
      if (rule.type === "boolean" && typeof value !== "boolean") errors.push(`${field} must be true or false`);
      if (rule.type === "email" && !/^\S+@\S+\.\S+$/.test(String(value).trim())) errors.push(`${field} must be a valid email`);
      if (rule.minLength && String(value).trim().length < rule.minLength) errors.push(`${field} must be at least ${rule.minLength} characters`);
      if (rule.maxLength && String(value).length > rule.maxLength) errors.push(`${field} must be at most ${rule.maxLength} characters`);
      if (rule.type === "number" && (!Number.isFinite(Number(value)) || Number(value) < (rule.min ?? -Infinity) || Number(value) > (rule.max ?? Infinity))) errors.push(`${field} must be a valid number`);
      if (rule.enum && !rule.enum.includes(value)) errors.push(`${field} must be one of: ${rule.enum.join(", ")}`);
      if (rule.type === "date" && Number.isNaN(Date.parse(value))) errors.push(`${field} must be a valid date`);
    }
    if (errors.length) return next(new ApiError(400, "Request validation failed", errors));
    next();
  };
}

module.exports = validateBody;
