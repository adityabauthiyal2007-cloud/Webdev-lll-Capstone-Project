function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let status = error.statusCode || 500;
  let message = error.message || "Internal server error";
  let details = error.details;

  if (error.name === "ValidationError") {
    status = 400;
    message = "Database validation failed";
    details = Object.values(error.errors).map((item) => item.message);
  } else if (error.code === 11000) {
    status = 409;
    message = "A record with that value already exists";
    details = Object.keys(error.keyValue || {});
  } else if (error.name === "CastError") {
    status = 400;
    message = "Invalid record id or field value";
  }

  if (status >= 500) console.error(error);
  res.status(status).json({
    msg: status === 500 && process.env.NODE_ENV === "production" ? "Internal server error" : message,
    ...(details ? { details } : {}),
  });
}

module.exports = errorHandler;
