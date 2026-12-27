/*
 * FILE:    src/utils/expireBookingsJob.js
 * LAYER:   Utility / Background Worker
 * PURPOSE: Periodic cleanup job running every 60 seconds.
 *          Finds bookings past `expiresAt` that are either:
 *            1. Still in "payment_pending" status (never paid for), OR
 *            2. In "active" status but unused (no entryTime recorded before expiresAt).
 *
 *          ACTIONS TAKEN FOR EXPIRED BOOKINGS:
 *            - Booking status set to "expired"
 *            - Associated Slot status reset to "free"
 *            - Associated pending Payment status set to "failed"
 *
 * DEPENDS ON:
 *   - src/models/Booking.js
 *   - src/models/Slot.js
 *   - src/models/Payment.js
 *
 * USED BY:  server.js (initialized on server boot)
 */

const Booking = require("../models/Booking");
const Slot    = require("../models/Slot");
const Payment = require("../models/Payment");
const { getIO } = require("../socket");

const checkAndExpireBookings = async () => {
  try {
    const now = new Date();

    // Query for bookings past expiresAt that are either:
    //  - payment_pending, OR
    //  - active with entryTime === null
    const expiredBookings = await Booking.find({
      expiresAt: { $lt: now },
      $or: [
        { status: "payment_pending" },
        { status: "active", entryTime: null },
      ],
    });

    if (!expiredBookings || expiredBookings.length === 0) {
      return;
    }

    console.log(`[expireBookingsJob] Found ${expiredBookings.length} expired booking(s). Cleaning up...`);
    
    for (const booking of expiredBookings) {
      // 1. Mark booking as expired
      booking.status = "expired";
      await booking.save();

      // 2. Free up the slot & emit real-time update
      if (booking.slotId) {
        await Slot.findByIdAndUpdate(booking.slotId, { status: "free" });

        getIO().emit("slotUpdated", {
          mallId: booking.mallId.toString(),
          slotId: booking.slotId.toString(),
          newStatus: "free",
        });
      }

      // 3. Mark pending payments as failed
      await Payment.updateMany(
        { bookingId: booking._id, status: "pending" },
        { $set: { status: "failed" } }
      );
    }

    console.log(`[expireBookingsJob] Successfully processed ${expiredBookings.length} expired booking(s).`);
  } catch (error) {
    console.error("[expireBookingsJob] Error during cleanup execution:", error);
  }
};

const startExpireBookingsJob = (intervalMs = 60000) => {
  console.log(`[expireBookingsJob] Background auto-expire job started (runs every ${intervalMs / 1000}s).`);
  // Run once immediately on start, then repeat every intervalMs
  checkAndExpireBookings();
  return setInterval(checkAndExpireBookings, intervalMs);
};

module.exports = { startExpireBookingsJob, checkAndExpireBookings };
