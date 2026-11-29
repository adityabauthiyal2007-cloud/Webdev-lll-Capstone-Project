const ApiError = require("../utils/ApiError");

function rateLimit({ windowMs = 15 * 60 * 1000, max = 30 } = {}) {
  const clients = new Map();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of clients) if (entry.resetAt <= now) clients.delete(key);
  }, windowMs).unref();

  return function limitRequests(req, res, next) {
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    let entry = clients.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      clients.set(key, entry);
    }
    entry.count += 1;
    res.setHeader("RateLimit-Limit", max);
    res.setHeader("RateLimit-Remaining", Math.max(0, max - entry.count));
    if (entry.count > max) return next(new ApiError(429, "Too many attempts. Please try again later."));
    next();
  };
}

module.exports = rateLimit;
