/*
 * FILE:    src/models/Payment.js
 * LAYER:   Data / Mongoose Model
 * PURPOSE: Defines the shape and constraints of a Payment document stored in MongoDB.
 *          Tracks transactions linked to Bookings (stub model for future gateway integration).
 *
 * SCHEMA FIELDS:
 *   bookingId    – ObjectId reference to the target Booking.
 *   amount       – Payment amount.
 *   status       – enum ("pending", "success", "failed").
 *   method       – Payment method string (e.g. "card", "upi", "stub").
 *   createdAt    – Auto-managed by Mongoose.
 *
 * USED BY:
 *   - src/controllers/paymentController.js (future)
 */

const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: [true, "bookingId is required for a payment."],
    },
    amount: {
      type: Number,
      required: [true, "Payment amount is required."],
      min: [0, "Payment amount cannot be negative."],
    },
    status: {
      type: String,
      enum: {
        values: ["pending", "success", "failed"],
        message: "Payment status must be pending, success, or failed.",
      },
      default: "pending",
    },
    method: {
      type: String,
      default: "stub",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ bookingId: 1 });

const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;
