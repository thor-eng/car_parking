/*
 * FILE:    src/utils/paymentGuard.js
 * LAYER:   Utility / Payment Security Guard
 * PURPOSE: Isolated helper function to validate and auto-expire stale "payment_pending" bookings.
 *          If a booking has been in "payment_pending" status past its payment window
 *          (e.g., 10 minutes or past expiresAt), it automatically:
 *            1. Updates booking status to "expired"
 *            2. Releases its associated slot back to "free"
 *            3. Marks pending payment records as "failed"
 *            4. Broadcasts a real-time `slotUpdated` event via Socket.io
 *
 *          Designed as an isolated guard to easily plug into real gateway webhooks / checks.
 *
 * DEPENDS ON:
 *   - src/models/Booking.js
 *   - src/models/Slot.js
 *   - src/models/Payment.js
 *   - src/socket.js (getIO)
 *
 * USED BY:
 *   - src/controllers/bookingController.js (getBookingById, getMyBookings, getBookingQR)
 *   - src/controllers/paymentController.js (confirmPayment guard)
 */

const Slot    = require("../models/Slot");
const Payment = require("../models/Payment");
const { getIO } = require("../socket");

// Window in milliseconds after creation during which payment must be completed (10 minutes)
const PAYMENT_WINDOW_MS = 10 * 60 * 1000;

/**
 * Checks if a single booking is past its allowed payment pending window.
 * If expired, frees the slot, updates statuses, and emits real-time update.
 *
 * @param {import("mongoose").Document | Object} bookingDoc
 * @returns {Promise<boolean>} Returns true if the booking was expired/cancelled, false if still valid.
 */
const checkAndExpirePendingBooking = async (bookingDoc) => {
  if (!bookingDoc || bookingDoc.status !== "payment_pending") {
    return false;
  }

  const now = Date.now();
  const createdAtMs = new Date(bookingDoc.createdAt).getTime();
  const expiresAtMs = bookingDoc.expiresAt ? new Date(bookingDoc.expiresAt).getTime() : 0;

  // Stale if created more than 10 minutes ago OR current time past expiresAt
  const isPastPaymentWindow = (now - createdAtMs) > PAYMENT_WINDOW_MS;
  const isPastExpiresAt = expiresAtMs > 0 && now > expiresAtMs;

  if (isPastPaymentWindow || isPastExpiresAt) {
    const bookingId = bookingDoc._id;
    const slotId = bookingDoc.slotId?._id || bookingDoc.slotId;
    const mallId = bookingDoc.mallId?._id || bookingDoc.mallId;

    // 1. Mark booking as expired
    // We check if bookingDoc has a save method (i.e., it's a Mongoose document). If so, we update its status and save it. Otherwise, we use Booking.findByIdAndUpdate to update the status directly in the database.
    if (typeof bookingDoc.save === "function") {
      bookingDoc.status = "expired";
      await bookingDoc.save();
    } else {
      const Booking = require("../models/Booking");
      await Booking.findByIdAndUpdate(bookingId, { status: "expired" });
      bookingDoc.status = "expired";
    }

    // 2. Free up the slot
    // If the booking has an associated slotId, we update that slot's status to "free". We also emit a real-time event via Socket.io to notify clients that the slot has been updated.
    if (slotId) {
      await Slot.findByIdAndUpdate(slotId, { status: "free" });

      if (mallId) {
        getIO().emit("slotUpdated", {
          mallId: mallId.toString(),
          slotId: slotId.toString(),
          newStatus: "free",
        });
      }
    }

    // 3. Mark pending payments as failed
    await Payment.updateMany(
      { bookingId, status: "pending" },
      { $set: { status: "failed" } }
    );

    return true;
  }

  return false;
};

module.exports = {
  PAYMENT_WINDOW_MS,
  checkAndExpirePendingBooking,
};
