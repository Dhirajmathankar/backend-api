const mongoose = require("mongoose");

// Local MongoDB by default. Set MONGO_URI_ATLAS in .env to use the Atlas cluster instead.
const LOCAL_URI = "mongodb://localhost:27017/memoria-Dev";

const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI_ATLAS
      ? process.env.MONGO_URI_ATLAS
      : LOCAL_URI;
    await mongoose.connect(uri);
    console.log(`✅ MongoDB Connected (${process.env.MONGO_URI_ATLAS ? "Atlas" : "local"})`);
  } catch (error) {
    console.error("❌ MongoDB Connection Failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
