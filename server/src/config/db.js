/*
 * FILE:    src/config/db.js
 * LAYER:   Config / Database
 * PURPOSE: Establishes a Mongoose connection to MongoDB using the
 *          MONGO_URI environment variable. Exports a single async
 *          function `connectDB()` that is called once at server startup.
 *
 * DEPENDS ON:  .env (for MONGO_URI)
 * USED BY:     server.js (called before the Express app starts listening)
 */

const mongoose = require("mongoose");

/**
 * connectDB
 * ---------
 * Reads MONGO_URI from process.env (already loaded by dotenv in server.js),
 * attempts a Mongoose connection, and logs the result.
 *
 * If the connection fails we log the error message and exit the process
 * with code 1 so the host/process manager knows the server didn't start
 * cleanly (rather than silently running with no DB).
 */
const connectDB = async () => {
  try {
    // Attempt to connect; mongoose.connect() returns a connection object
    const conn = await mongoose.connect(process.env.MONGO_URI);

    // conn.connection.host gives the hostname of the connected MongoDB server
    // (e.g. "localhost" for a local instance, or an Atlas cluster host)
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    // Log the specific Mongoose/driver error so it's easy to diagnose
    // (wrong URI, network issue, auth failure, etc.)
    console.error(`❌ MongoDB connection failed: ${error.message}`);

    // Exit immediately — running without a DB would cause every request to fail
    process.exit(1);
  }
};

module.exports = connectDB;
