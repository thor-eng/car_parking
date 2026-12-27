/*
 * FILE:    src/routes/bookingRoutes.js
 * LAYER:   Routes
 * PURPOSE: User booking & Gate scan endpoints.
 *
 *   POST /api/bookings/scan   — gate entry scanner endpoint (cryptographically verified via qrToken)
 *   GET  /api/bookings/my     — get all bookings for logged-in user (protected: verifyToken)
 *   POST /api/bookings        — initiate a booking with atomic slot locking (protected: verifyToken)
 *   GET  /api/bookings/:id    — get booking details (protected: verifyToken)
 *   GET  /api/bookings/:id/qr — get QR code PNG image for active booking (protected: verifyToken)
 *
 * DEPENDS ON:
 *   - express
 *   - src/middleware/authMiddleware.js      (verifyToken)
 *   - src/controllers/bookingController.js (createBooking, getBookingById, getMyBookings, getBookingQR, scanEntry)
 *
 * USED BY:
 *   - src/app.js (mounted at /api/bookings)
 */

const express = require("express");
const { verifyToken } = require("../middleware/authMiddleware");
const {
  createBooking,
  getBookingById,
  getMyBookings,
  getBookingQR,
  scanEntry,
} = require("../controllers/bookingController");

const router = express.Router();

// ── Gate Entry Scan endpoint (public / kiosk auth via signed QR JWT) ─────────
router.post("/scan", scanEntry);

// ── User authenticated endpoints ─────────────────────────────────────────────
router.use(verifyToken);

// GET /api/bookings/my — get all bookings for the logged-in user
router.get("/my", getMyBookings);

// POST /api/bookings — create a booking
router.post("/", createBooking);

// GET /api/bookings/:id — get booking details
router.get("/:id", getBookingById);

// GET /api/bookings/:id/qr — get QR code image as base64 Data URL
router.get("/:id/qr", getBookingQR);

module.exports = router;
