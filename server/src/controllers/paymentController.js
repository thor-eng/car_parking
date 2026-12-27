/*
 * FILE:    src/controllers/paymentController.js
 * LAYER:   Controller
 * PURPOSE: Handles payment operations (mock/stub gateway).
 *
 *   createPaymentSession — POST /api/payments/create (protected: verifyToken)
 *                          Body: { bookingId }
 *                          Creates a Payment doc in "pending" status, returns a fake session object.
 *
 *   confirmPayment       — POST /api/payments/confirm (protected: verifyToken)
 *                          Body: { bookingId }
 *                          Marks Payment as "success" and Booking as "active".
 *                          Generates a qrToken for check-in.
 *
 * DEPENDS ON:
 *   - src/models/Payment.js
 *   - src/models/Booking.js
 *
 * USED BY:
 *   - src/routes/paymentRoutes.js
 */

const Payment = require("../models/Payment");
const Booking = require("../models/Booking");
const { signBookingToken } = require("../utils/tokenSigner");
const { checkAndExpirePendingBooking } = require("../utils/paymentGuard");

// ─────────────────────────────────────────────────────────────────────────────
// createPaymentSession — POST /api/payments/create
// ─────────────────────────────────────────────────────────────────────────────
const createPaymentSession = async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "bookingId is required.",
      });
    }

    // Verify booking exists
    // this await Booking.findById(bookingId) retrieves the booking document from the database using the provided bookingId. If no booking is found, it responds with a 404 Not Found status and a message indicating that the booking was not found.
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    // Guard rail: check if booking has expired past payment window
    // this await checkAndExpirePendingBooking(booking) checks if the booking has expired past its payment window. If it has expired, it updates the booking status accordingly. If the booking was expired or its status is not "payment_pending", it responds with a 400 Bad Request status and a message indicating that payment cannot be initiated due to the booking's current state.
    const wasExpired = await checkAndExpirePendingBooking(booking);
    if (wasExpired || booking.status !== "payment_pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot initiate payment. Booking is in "${booking.status}" state (payment window exceeded or expired).`,
      });
    }

    // Create Payment document
  
    const payment = new Payment({
      bookingId: booking._id,
      amount: booking.amount,
      status: "pending",
      method: "mock_card",
    });

    await payment.save();

    return res.status(201).json({
      success: true,
      message: "Payment session created.",
      clientSecret: `mock_secret_${payment._id}`,
      paymentId: payment._id,
      amount: payment.amount,
    });
  } catch (error) {
    console.error("[paymentController.createPaymentSession] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while creating payment session.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// confirmPayment — POST /api/payments/confirm
// ─────────────────────────────────────────────────────────────────────────────
const confirmPayment = async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "bookingId is required.",
      });
    }

    // Find the booking
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    // Guard rail: check if booking has expired past payment window
    const wasExpired = await checkAndExpirePendingBooking(booking);
    if (wasExpired || booking.status !== "payment_pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot confirm payment. Booking is in "${booking.status}" state (payment window exceeded or expired).`,
      });
    }

    // Find pending payment or latest payment for this booking
    // this await Payment.findOne({ bookingId: booking._id, status: "pending" }) searches for a Payment document associated with the booking that is currently in a "pending" status. If no such payment exists, it creates a new Payment document with a "success" status directly. If a pending payment is found, it updates its status to "success". This ensures that the payment process is completed and recorded correctly.
    let payment = await Payment.findOne({ bookingId: booking._id, status: "pending" });
    if (!payment) {
      // If no pending payment exists, create a completed payment doc directly
      payment = new Payment({
        bookingId: booking._id,
        amount: booking.amount,
        status: "success",
        method: "mock_card",
      });
    } else {
      payment.status = "success";
    }

    await payment.save();

    // Generate signed JWT qrToken and mark booking as "active"
    const qrToken = signBookingToken({
      bookingId: booking._id,
      slotId: booking.slotId,
      mallId: booking.mallId,
      userId: booking.userId,
    });

    booking.status = "active";
    booking.qrToken = qrToken;
    await booking.save();

    return res.status(200).json({
      success: true,
      message: "Payment confirmed and booking is now active.",
      booking,
      payment,
    });
  } catch (error) {
    console.error("[paymentController.confirmPayment] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while confirming payment.",
    });
  }
};

module.exports = { createPaymentSession, confirmPayment };


