const mongoose = require("mongoose");
const dns = require("node:dns");

// Work around DNS resolvers that reject the SRV query used by mongodb+srv URIs.
dns.setServers([process.env.MONGODB_DNS_SERVER || "8.8.8.8"]);

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is missing from the backend .env file");

  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  console.log("MongoDB connected");
}

module.exports = { connectDB };
