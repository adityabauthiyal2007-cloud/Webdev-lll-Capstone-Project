const Complaint = require("../models/Complaint");
const Due = require("../models/Due");
const User = require("../models/User");
const VisitorPass = require("../models/VisitorPass");
const asyncHandler = require("../utils/asyncHandler");

const adminSummary = asyncHandler(async (req, res) => {
  const [complaintStatuses, topCategories, dueTotals, usersByRole, visitorTotals] = await Promise.all([
    Complaint.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Complaint.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 5 }]),
    Due.aggregate([
      { $group: { _id: "$status", totalAmount: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    VisitorPass.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
  ]);
  res.json({ complaintStatuses, topCategories, dueTotals, usersByRole, visitorTotals, generatedAt: new Date() });
});

module.exports = { adminSummary };
