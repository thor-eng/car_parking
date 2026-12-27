/*
 * FILE:    src/utils/tokenSigner.js
 * LAYER:   Utility / Security
 * PURPOSE: Provides helper functions to sign and verify secure QR tokens for bookings.
 *
 * FUNCTIONS:
 *   signBookingToken(payload)  – Signs a JWT containing bookingId, slotId, mallId, userId.
 *   verifyBookingToken(token)  – Verifies and decodes a signed booking JWT.
 *
 * DEPENDS ON:
 *   - jsonwebtoken (npm package)
 *   - process.env.JWT_SECRET
 *
 * USED BY:
 *   - src/controllers/paymentController.js (attached upon payment confirm)
 *   - src/controllers/bookingController.js (verified upon gate entry)
 */

const jwt = require("jsonwebtoken");

/**
 * Signs a payload ({ bookingId, slotId, mallId, userId }) into a secure JWT.
 * @param {Object} payload
 * @returns {string} Signed JWT token string
 */
const signBookingToken = (payload) => {
  const secret = process.env.JWT_SECRET || "fallback_secret_key";
  return jwt.sign(payload, secret);
};

/**
 * Verifies and decodes a booking JWT token string.
 * @param {string} token
 * @returns {Object} Decoded payload
 */
const verifyBookingToken = (token) => {
  const secret = process.env.JWT_SECRET || "fallback_secret_key";
  return jwt.verify(token, secret);
};

module.exports = {
  signBookingToken,
  verifyBookingToken,
};
