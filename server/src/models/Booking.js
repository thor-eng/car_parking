/*
 * FILE:    src/models/Booking.js
 * LAYER:   Data / Mongoose Model
 * PURPOSE: Defines the shape and constraints of a Booking document stored in MongoDB.
 *          Tracks the lifecycle of a user's parking reservation from initial selection
 *          to payment, check-in, check-out, or cancellation/expiration.
 *
 * SCHEMA FIELDS:
 *   userId       – ObjectId reference to the User who made the booking.
 *   mallId       – ObjectId reference to the Mall.
 *   slotId       – ObjectId reference to the reserved Slot.
 *   amount       – Calculated price for the booking.
 *   status       – enum ("payment_pending", "active", "completed", "cancelled", "expired").
 *   qrToken      – Unique QR payload generated after payment succeeds.
 *   entryTime    – Timestamp when vehicle checked in.
 *   exitTime     – Timestamp when vehicle checked out.
 *   expiresAt    – Cutoff time for completing payment (e.g. now + 20 mins).
 *   createdAt    – Auto-managed by Mongoose.
 *
 * USED BY:
 *   - src/controllers/bookingController.js
 */

const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "userId is required for a booking."],
    },
    mallId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mall",
      required: [true, "mallId is required for a booking."],
    },
    slotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Slot",
      required: [true, "slotId is required for a booking."],
    },
    amount: {
      type: Number,
      required: [true, "Booking amount is required."],
      min: [0, "Amount cannot be negative."],
      default: 0,
    },
    status: {
      type: String,
      enum: {
        values: [
          "payment_pending",
          "active",
          "completed",
          "cancelled",
          "expired",
        ],
        message: "Status must be payment_pending, active, completed, cancelled, or expired.",
      },
      default: "payment_pending",
    },
    qrToken: {
      type: String,
      default: null,
    },
    entryTime: {
      type: Date,
      default: null,
    },
    exitTime: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: [true, "expiresAt timestamp is required."],
    },
  },
  {
    timestamps: true,
  }
);

// Indexing for quick lookups on user bookings and slot status checks
bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ slotId: 1, status: 1 });
bookingSchema.index({ expiresAt: 1, status: 1 });

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;
