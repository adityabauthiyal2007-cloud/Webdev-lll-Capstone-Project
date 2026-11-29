const crypto = require("node:crypto");

function createVisitorCode() {
  return crypto.randomBytes(5).toString("hex").toUpperCase();
}

module.exports = createVisitorCode;
