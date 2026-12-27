/*
 * FILE:    server.js
 * LAYER:   Entry Point
 * PURPOSE: Bootstraps the entire backend:
 *            1. Loads environment variables from .env
 *            2. Connects to MongoDB via connectDB()
 *            3. Initializes Socket.io on the HTTP server
 *            4. Starts background auto-expiration job for bookings
 *            5. Starts the HTTP server on PORT
 *
 * DEPENDS ON:  dotenv, http, src/config/db.js, src/app.js, src/socket.js
 * USED BY:     npm start / npm run dev  (package.json scripts)
 */

// Step 1 — Load .env variables into process.env FIRST
require("dotenv").config();

const http = require("http");
const app = require("./src/app");                     // Express application instance
const connectDB = require("./src/config/db");         // Mongoose connection function
const { initSocket } = require("./src/socket");        // Socket.io initialization
const { startExpireBookingsJob } = require("./src/utils/expireBookingsJob");

// Read PORT from .env; fall back to 5000 if not set
const PORT = process.env.PORT || 5000;

// Step 2 — Connect to MongoDB
connectDB();

// Step 3 — Create HTTP server & attach Socket.io
const httpServer = http.createServer(app);
initSocket(httpServer);

// Step 4 — Start background auto-expiration job for unpaid/unused bookings (every 60s)
startExpireBookingsJob(60000);

// Step 5 — Start the HTTP server
httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
});
