const mongoose = require("mongoose");
const { MONGO_URI } = require("../config/env");

module.exports = async () => {
  try {
    await mongoose.connect(MONGO_URI, {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000
    });
    console.log(" MongoDB connected successfully");
  } catch (err) {
    console.error(" MongoDB connection failed:", err.message);
    setTimeout(() => {
      console.log(" Retrying MongoDB connection...");
      module.exports();
    }, 4000);
  }
};
