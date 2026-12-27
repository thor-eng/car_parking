/*
 * FILE:    src/routes/analyticsRoutes.js
 * LAYER:   Routes
 * PURPOSE: Admin analytics endpoints.
 *
 *   GET /api/admin/analytics/overview         — overview counts (13.1)
 *   GET /api/admin/analytics/revenue/daily    — daily revenue (13.2)
 *   GET /api/admin/analytics/revenue/weekly   — weekly revenue trend (13.3)
 *   GET /api/admin/analytics/peak-hours       — check-in peak hours (13.4)
 *   GET /api/admin/analytics/most-used-mall   — top used mall (13.5)
 *   GET /api/admin/analytics/most-booked-slot — top booked slot (13.6)
 *   GET /api/admin/analytics/avg-parking-time — average parking duration (13.7)
 *
 * Protected by verifyToken + verifyAdmin.
 *
 * DEPENDS ON:
 *   - express
 *   - src/middleware/authMiddleware.js          (verifyToken, verifyAdmin)
 *   - src/controllers/analyticsController.js   (aggregation handlers)
 *
 * USED BY:
 *   - src/app.js (mounted at /api/admin/analytics)
 */

const express = require("express");
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");
const {
  getOverview,
  getDailyRevenue,
  getWeeklyRevenue,
  getPeakHours,
  getMostUsedMall,
  getMostBookedSlot,
  getAvgParkingTime,
} = require("../controllers/analyticsController");

const router = express.Router();

// Guard all analytics routes with verifyToken AND verifyAdmin
router.use(verifyToken, verifyAdmin);

// 13.1 Overview counts
router.get("/overview", getOverview);

// 13.2 Daily revenue
router.get("/revenue/daily", getDailyRevenue);

// 13.3 Weekly revenue trend
router.get("/revenue/weekly", getWeeklyRevenue);

// 13.4 Peak hours distribution
router.get("/peak-hours", getPeakHours);

// 13.5 Most used mall
router.get("/most-used-mall", getMostUsedMall);

// 13.6 Most booked slot
router.get("/most-booked-slot", getMostBookedSlot);

// 13.7 Average parking time
router.get("/avg-parking-time", getAvgParkingTime);

module.exports = router;
