const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "../../.env") });

const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const User = require("../models/User");

async function seedAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.startsWith("replace_with_")) {
    throw new Error("Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD in backend/.env first");
  }
  if (ADMIN_PASSWORD.length < 12) throw new Error("Use an admin password with at least 12 characters");

  await connectDB();
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = "admin";
    existing.name = ADMIN_NAME.trim();
    await existing.save();
    console.log(`Promoted ${email} to admin`);
  } else {
    await User.create({
      name: ADMIN_NAME.trim(),
      email,
      password: await bcrypt.hash(ADMIN_PASSWORD, 12),
      role: "admin",
    });
    console.log(`Created admin account for ${email}`);
  }
  await mongoose.connection.close();
}

seedAdmin().catch(async (error) => {
  console.error("Admin seed failed:", error.message);
  await mongoose.connection.close();
  process.exit(1);
});
