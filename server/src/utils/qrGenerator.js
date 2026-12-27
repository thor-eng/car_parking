/*
 * FILE:    src/utils/qrGenerator.js
 * LAYER:   Utility / Image Generator
 * PURPOSE: Converts string payloads (e.g. signed JWT tokens) into base64 Data URL PNGs.
 *
 * FUNCTIONS:
 *   generateQRCodeDataURL(text) – Returns a Promise resolving to "data:image/png;base64,..."
 *
 * DEPENDS ON:
 *   - qrcode (npm package)
 *
 * USED BY:
 *   - src/controllers/bookingController.js (GET /api/bookings/:id/qr)
 */

const QRCode = require("qrcode");

/**
 * Converts a text payload into a base64 PNG Data URL string.
 * @param {string} text - Payload to encode in the QR code
 * @returns {Promise<string>} Resolves to data URL string
 */
const generateQRCodeDataURL = async (text) => {
  if (!text) {
    throw new Error("Text payload is required to generate a QR code.");
  }
  return await QRCode.toDataURL(text, {
    errorCorrectionLevel: "H",
    margin: 2,
    width: 250,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });
};

module.exports = {
  generateQRCodeDataURL,
};
