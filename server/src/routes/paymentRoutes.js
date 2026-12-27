/*
 * FILE:    src/routes/paymentRoutes.js
 * LAYER:   Routes
 * PURPOSE: Payment endpoints & Real Gateway Swap-In Reference.
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * 📝 REAL GATEWAY INTEGRATION REFERENCE (RAZORPAY / STRIPE DROP-IN GUIDE)
 * ═══════════════════════════════════════════════════════════════════════════════
 * When transitioning from mock payments to a live payment gateway (Razorpay / Stripe),
 * only the following TWO functions in `src/controllers/paymentController.js`
 * need to be swapped:
 *
 * 1. `createPaymentSession` (POST /api/payments/create)
 *    ─────────────────────────────────────────────────
 *    - Current Mock: Creates a Payment document in "pending" status and returns a
 *      mock clientSecret (`mock_secret_<id>`).
 *    - Razorpay Replacement:
 *        const order = await razorpay.orders.create({
 *          amount: booking.amount * 100, // paise
 *          currency: "INR",
 *          receipt: `receipt_${booking._id}`,
 *        });
 *        return res.json({ success: true, orderId: order.id, amount: order.amount, key: process.env.RAZORPAY_KEY_ID });
 *    - Stripe Replacement:
 *        const paymentIntent = await stripe.paymentIntents.create({
 *          amount: booking.amount * 100, // cents
 *          currency: "inr",
 *          metadata: { bookingId: booking._id.toString() },
 *        });
 *        return res.json({ success: true, clientSecret: paymentIntent.client_secret });
 *
 * 2. `confirmPayment` (POST /api/payments/confirm OR Webhook Endpoint)
 *    ────────────────────────────────────────────────────────────────
 *    - Current Mock: Marks Payment document as "success", updates Booking to "active",
 *      and signs the JWT `qrToken`.
 *    - Razorpay Replacement:
 *        Verify HMAC-SHA256 signature using `crypto.createHmac("sha256", secret)` on
 *        `${orderId}|${paymentId}`. If valid:
 *          - Mark Payment status "success", save `transactionId: paymentId`.
 *          - Set Booking status to "active" & generate `qrToken`.
 *    - Stripe Replacement (Recommended via Webhook `POST /api/payments/webhook`):
 *        Verify `stripe.webhooks.constructEvent(rawBody, sig, endpointSecret)` for event
 *        `payment_intent.succeeded`. Retrieve `bookingId` from `paymentIntent.metadata`,
 *        mark Payment as "success", set Booking to "active", and generate `qrToken`.
 *
 * All guardrails (auto-expiration via `paymentGuard.js`, background worker cleanup,
 * and Socket.io broadcasts) will continue functioning seamlessly without modification.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * DEPENDS ON:
 *   - express
 *   - src/middleware/authMiddleware.js     (verifyToken)
 *   - src/controllers/paymentController.js (createPaymentSession, confirmPayment)
 *
 * USED BY:
 *   - src/app.js (mounted at /api/payments)
 */

const express = require("express");
const { verifyToken } = require("../middleware/authMiddleware");
const {
  createPaymentSession,
  confirmPayment,
} = require("../controllers/paymentController");

const router = express.Router();

// Protect all payment endpoints with token verification
router.use(verifyToken);

// POST /api/payments/create — create payment session
router.post("/create", createPaymentSession);

// POST /api/payments/confirm — confirm payment and activate booking
router.post("/confirm", confirmPayment);

module.exports = router;
