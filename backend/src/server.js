const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const app = require("./app");
const validateEnv = require("./config/env");
const { connectDB } = require("./config/db");

async function startServer() {
  validateEnv();
  await connectDB();
  const port = Number(process.env.PORT || 8080);
  const server = app.listen(port, () => console.log(`SocietyHub API listening on port ${port}`));

  const shutdown = async (signal) => {
    console.log(`${signal} received; closing SocietyHub API`);
    server.close(async () => {
      const mongoose = require("mongoose");
      await mongoose.connection.close();
      process.exit(0);
    });
  };
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error) => {
  console.error("Could not start SocietyHub API:", error.message);
  process.exit(1);
});
