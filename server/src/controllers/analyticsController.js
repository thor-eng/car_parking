/*
 * FILE:    src/controllers/analyticsController.js
 * LAYER:   Controller
 * PURPOSE: Provides aggregation endpoints for Admin Analytics.
 *
 * ENDPOINTS:
 *   GET /api/admin/analytics/overview         – Total slots, occupied, booked, free counts
 *   GET /api/admin/analytics/revenue/daily    – Today's total successful revenue
 *   GET /api/admin/analytics/revenue/weekly   – Last 7 days revenue grouped by day
 *   GET /api/admin/analytics/peak-hours       – Booking check-in distribution by hour of day
 *   GET /api/admin/analytics/most-used-mall   – Mall with the highest booking count
 *   GET /api/admin/analytics/most-booked-slot – Single slot with the highest booking count
 *   GET /api/admin/analytics/avg-parking-time – Average parking duration in minutes
 *
 * DEPENDS ON:
 *   - src/models/Mall.js
 *   - src/models/Slot.js
 *   - src/models/Booking.js
 *   - src/models/Payment.js
 *
 * USED BY:
 *   - src/routes/analyticsRoutes.js
 */

const mongoose = require("mongoose");
const Mall    = require("../models/Mall");
const Slot    = require("../models/Slot");
const Booking = require("../models/Booking");
const Payment = require("../models/Payment");

// ─────────────────────────────────────────────────────────────────────────────
// 13.1 — getOverview: Total, Occupied, Booked, Free slots across all malls
// ─────────────────────────────────────────────────────────────────────────────
const getOverview = async (req, res) => {
  try {
    const totalMalls = await Mall.countDocuments();
    const totalSlots = await Slot.countDocuments();
    const freeSlots = await Slot.countDocuments({ status: "free" });
    const bookedSlots = await Slot.countDocuments({ status: "booked" });
    const occupiedSlots = await Slot.countDocuments({ status: "occupied" });

    return res.status(200).json({
      success: true,
      data: {
        totalMalls,
        totalSlots,
        freeSlots,
        bookedSlots,
        occupiedSlots,
      },
    });
  } catch (error) {
    console.error("[analyticsController.getOverview] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load overview analytics.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 13.2 — getDailyRevenue: Sum successful payments created today
// ─────────────────────────────────────────────────────────────────────────────
const getDailyRevenue = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const result = await Payment.aggregate([
      {
        $match: {
          status: "success",
          createdAt: { $gte: startOfDay, $lte: endOfDay },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$amount" },
          transactionCount: { $sum: 1 },
        },
      },
    ]);

    const dailyRevenue = result.length > 0 ? result[0].totalRevenue : 0;
    const transactionCount = result.length > 0 ? result[0].transactionCount : 0;

    return res.status(200).json({
      success: true,
      data: {
        date: startOfDay.toISOString().split("T")[0],
        dailyRevenue,
        transactionCount,
      },
    });
  } catch (error) {
    console.error("[analyticsController.getDailyRevenue] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load daily revenue.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 13.3 — getWeeklyRevenue: Last 7 days revenue grouped by day
// ─────────────────────────────────────────────────────────────────────────────
const getWeeklyRevenue = async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const rawStats = await Payment.aggregate([
      {
        $match: {
          status: "success",
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          revenue: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Build continuous 7-day array
    const dateMap = {};
    rawStats.forEach((item) => {
      dateMap[item._id] = item.revenue;
    });

    const weeklyData = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const dayName = d.toLocaleDateString("en-US", { weekday: "short" });

      weeklyData.push({
        date: dateStr,
        day: dayName,
        revenue: dateMap[dateStr] || 0,
      });
    }

    const totalWeeklyRevenue = weeklyData.reduce((acc, curr) => acc + curr.revenue, 0);

    return res.status(200).json({
      success: true,
      data: {
        totalWeeklyRevenue,
        weeklyTrend: weeklyData,
      },
    });
  } catch (error) {
    console.error("[analyticsController.getWeeklyRevenue] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load weekly revenue trend.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 13.4 — getPeakHours: Check-in counts grouped by hour of day (0-23)
// ─────────────────────────────────────────────────────────────────────────────
const getPeakHours = async (req, res) => {
  try {
    const result = await Booking.aggregate([
      {
        $match: {
          entryTime: { $ne: null },
        },
      },
      {
        $group: {
          _id: { $hour: "$entryTime" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const hourMap = {};
    result.forEach((item) => {
      hourMap[item._id] = item.count;
    });

    // Populate all 24 hours (00:00 to 23:00)
    const peakHours = [];
    for (let h = 0; h < 24; h++) {
      const formattedHour = `${h < 10 ? "0" : ""}${h}:00`;
      peakHours.push({
        hourNumber: h,
        hour: formattedHour,
        count: hourMap[h] || 0,
      });
    }

    return res.status(200).json({
      success: true,
      data: peakHours,
    });
  } catch (error) {
    console.error("[analyticsController.getPeakHours] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load peak hours analytics.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 13.5 — getMostUsedMall: Mall with the highest booking count
// ─────────────────────────────────────────────────────────────────────────────
const getMostUsedMall = async (req, res) => {
  try {
    const result = await Booking.aggregate([
      {
        $group: {
          _id: "$mallId",
          totalBookings: { $sum: 1 },
          completedBookings: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
        },
      },
      { $sort: { totalBookings: -1 } },
      { $limit: 1 },
    ]);

    if (!result || result.length === 0 || !result[0]._id) {
      return res.status(200).json({
        success: true,
        data: null,
        message: "No mall bookings recorded yet.",
      });
    }

    const mall = await Mall.findById(result[0]._id).lean();

    return res.status(200).json({
      success: true,
      data: {
        mallId: result[0]._id,
        mallName: mall?.name || "Unknown Mall",
        location: mall?.location || "N/A",
        totalBookings: result[0].totalBookings,
        completedBookings: result[0].completedBookings,
      },
    });
  } catch (error) {
    console.error("[analyticsController.getMostUsedMall] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load most used mall.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 13.6 — getMostBookedSlot: Single slot with highest booking count
// ─────────────────────────────────────────────────────────────────────────────
const getMostBookedSlot = async (req, res) => {
  try {
    const result = await Booking.aggregate([
      {
        $group: {
          _id: "$slotId",
          mallId: { $first: "$mallId" },
          bookingCount: { $sum: 1 },
        },
      },
      { $sort: { bookingCount: -1 } },
      { $limit: 1 },
    ]);

    if (!result || result.length === 0 || !result[0]._id) {
      return res.status(200).json({
        success: true,
        data: null,
        message: "No slot bookings recorded yet.",
      });
    }

    const slot = await Slot.findById(result[0]._id).lean();
    const mall = await Mall.findById(result[0].mallId).lean();

    return res.status(200).json({
      success: true,
      data: {
        slotId: result[0]._id,
        slotNumber: slot?.slotNumber || "N/A",
        mallName: mall?.name || "Unknown Mall",
        location: mall?.location || "N/A",
        bookingCount: result[0].bookingCount,
      },
    });
  } catch (error) {
    console.error("[analyticsController.getMostBookedSlot] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load most booked slot.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 13.7 — getAvgParkingTime: Average (exitTime - entryTime) across completed bookings
// ─────────────────────────────────────────────────────────────────────────────
const getAvgParkingTime = async (req, res) => {
  try {
    const result = await Booking.aggregate([
      {
        $match: {
          status: "completed",
          entryTime: { $ne: null },
          exitTime: { $ne: null },
        },
      },
      {
        $project: {
          durationMinutes: {
            $divide: [
              { $subtract: ["$exitTime", "$entryTime"] },
              1000 * 60, // convert ms to minutes
            ],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgMinutes: { $avg: "$durationMinutes" },
          totalCompleted: { $sum: 1 },
        },
      },
    ]);

    if (!result || result.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          avgMinutes: 0,
          formatted: "0 mins",
          totalCompleted: 0,
        },
      });
    }

    const avgMinutes = Math.round(result[0].avgMinutes || 0);
    const hours = Math.floor(avgMinutes / 60);
    const mins = avgMinutes % 60;
    const formatted = hours > 0 ? `${hours}h ${mins}m` : `${mins} mins`;

    return res.status(200).json({
      success: true,
      data: {
        avgMinutes,
        formatted,
        totalCompleted: result[0].totalCompleted,
      },
    });
  } catch (error) {
    console.error("[analyticsController.getAvgParkingTime] Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to calculate average parking time.",
    });
  }
};

module.exports = {
  getOverview,
  getDailyRevenue,
  getWeeklyRevenue,
  getPeakHours,
  getMostUsedMall,
  getMostBookedSlot,
  getAvgParkingTime,
};
