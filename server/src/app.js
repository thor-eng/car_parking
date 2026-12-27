/*
 * FILE:    src/app.js
 * LAYER:   Application / Express Setup
 * PURPOSE: Creates and configures the Express application instance.
 *          At this stage: JSON body parsing + GET /api/health +
 *          POST /api/auth/* routes + POST /api/admin/malls.
 *          Additional routes will be mounted here in future prompts.
 *
 * DEPENDS ON:
 *   - express                    (npm package)
 *   - src/routes/authRoutes.js   (mounted at /api/auth)
 *   - src/routes/mallRoutes.js   (mounted at /api/admin)
 *
 * USED BY:     server.js (imports `app` and calls app.listen())
 */

const express         = require("express");
const cors            = require("cors");
const authRoutes      = require("./routes/authRoutes"); // auth: register, login, logout
const userRoutes      = require("./routes/userRoutes"); // user: profile view & update
const mallRoutes      = require("./routes/mallRoutes"); // mall: CRUD (admin only)
const analyticsRoutes = require("./routes/analyticsRoutes"); // analytics: aggregate stats (admin only)
const userMallRoutes  = require("./routes/userMallRoutes"); // mall: user browsing & search
const bookingRoutes   = require("./routes/bookingRoutes"); // bookings: user reservation & slot locking
const paymentRoutes   = require("./routes/paymentRoutes"); // payments: create & confirm stub session

// Create the Express application instance
const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────

app.use(cors());

// Parse incoming requests with JSON payloads.
// This makes req.body available as a JS object on any route that receives JSON.
app.use(express.json());

// ─── Health-check route ───────────────────────────────────────────────────────
// HTTP Method : GET
// Path        : /api/health
// Middleware  : none (public — no auth needed; monitoring tools must reach this)
// Request     : no body, no params, no query
// Response    : 200 { status: "ok" }
//
// Used by: uptime monitors, CI pipelines, and manual curl checks to confirm
// the Express server is alive and responding.
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// ─── API Route mounts ────────────────────────────────────────────────────────
// Each router handles one domain; mounted under a shared /api prefix.

// Auth routes: POST /api/auth/register, POST /api/auth/login, etc.
app.use("/api/auth", authRoutes);

// User routes: GET /api/users/me, PUT /api/users/me (protected: verifyToken)
app.use("/api/users", userRoutes);

// Admin routes: /api/admin/malls, /api/admin/analytics (protected: verifyToken + verifyAdmin)
app.use("/api/admin", mallRoutes);
app.use("/api/admin/analytics", analyticsRoutes);

// User Mall routes: GET /api/malls, GET /api/malls/search (protected: verifyToken)
app.use("/api/malls", userMallRoutes);

// Booking routes: POST /api/bookings (protected: verifyToken)
app.use("/api/bookings", bookingRoutes);

// Payment routes: POST /api/payments/create, POST /api/payments/confirm (protected: verifyToken)
app.use("/api/payments", paymentRoutes);

module.exports = app;


