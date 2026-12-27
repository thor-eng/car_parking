/*
 * FILE:    src/controllers/bookingController.js
 * LAYER:   Controller
 * PURPOSE: Handles business logic for user booking requests.
 *
 *   createBooking — POST /api/bookings (protected: verifyToken)
 *                   Atomically locks a slot (status: "free" -> "booked")
 *                   and creates a Booking document in "payment_pending" status,
 *                   expiring 20 minutes from creation.
 *
 * DEPENDS ON:
 *   - src/models/Booking.js
 *   - src/models/Slot.js
 *   - src/models/Mall.js
 *
 * USED BY:
 *   - src/routes/bookingRoutes.js
 */

const Booking = require("../models/Booking");
const Slot    = require("../models/Slot");
const Mall    = require("../models/Mall");
const { generateQRCodeDataURL } = require("../utils/qrGenerator");
const { verifyBookingToken }    = require("../utils/tokenSigner");
const { getIO }                 = require("../socket");
const { checkAndExpirePendingBooking } = require("../utils/paymentGuard");

// ─────────────────────────────────────────────────────────────────────────────
// createBooking — POST /api/bookings
// ─────────────────────────────────────────────────────────────────────────────
/*
 * Body: { slotId }
 * Returns: 201 Created with booking details and updated slot.
 * Error: 409 Conflict if slot is already booked/occupied or not free.
 */
const createBooking = async (req, res) => {
  let lockedSlot = null;
  try {
    const { slotId } = req.body;
    const userId = req.user?.userId;
    // Guard rails for missing parameters or user context
    //this if() checks if the slotId is not provided in the request body. If it's missing, it responds with a 400 Bad Request status and a message indicating that slotId is required.
    if (!slotId) {
      return res.status(400).json({
        success: false,
        message: "slotId is required.",
      });
    }
    //this if() checks if the userId is not present in the request context (req.user). If it's missing, it responds with a 401 Unauthorized status and a message indicating that the user context is missing and they should log in again.
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User context missing. Please log in again.",
      });
    }

    // ── Step 1: Atomic slot locking ───────────────────────────────────────────
    // findOneAndUpdate with filter { _id: slotId, status: "free" } ensures only
    // one concurrent request can successfully claim the slot.
    // this await Slot.findOneAndUpdate(...) attempts to find a slot document with the specified slotId and a status of "free". If it finds such a document, it updates its status to "booked" and returns the updated document. If no document is found (meaning the slot is already booked or occupied), it returns null.
    lockedSlot = await Slot.findOneAndUpdate(
      { _id: slotId, status: "free" },
      { $set: { status: "booked" } },
      { new: true }
    );

    // If nothing was updated, the slot is either occupied, booked, or invalid
    // this if() checks if the lockedSlot is null, which means that the slot was not available for booking (either it was already booked or occupied). If that's the case, it responds with a 409 Conflict status and a message indicating that the slot is no longer available or already booked.
    if (!lockedSlot) {
      return res.status(409).json({
        success: false,
        message: "Slot is no longer available or already booked.",
      });
    }
    
    // ── Step 2: Fetch parent Mall for pricing ────────────────────────────────
    // this await Mall.findById(lockedSlot.mallId) retrieves the mall document associated with the locked slot using its mallId. This is necessary to get pricing information for the booking. If the mall document is not found (which should not happen under normal circumstances), it rolls back the slot status to "free" and responds with a 404 Not Found status and a message indicating that the associated mall was not found.
    const mall = await Mall.findById(lockedSlot.mallId);
    if (!mall) {
      // Rollback slot status if parent mall document does not exist
      await Slot.findByIdAndUpdate(slotId, { status: "free" });
      return res.status(404).json({
        success: false,
        message: "Associated mall not found.",
      });
    }

    // ── Step 3: Compute expiration time (now + 20 minutes) ───────────────────
    // this 20 * 60 * 1000 calculates the number of milliseconds in 20 minutes (20 minutes * 60 seconds per minute * 1000 milliseconds per second). This value is used to determine when the booking will expire if payment is not completed within that time frame.
    const TWENTY_MINUTES_MS = 20 * 60 * 1000;
    const expiresAt = new Date(Date.now() + TWENTY_MINUTES_MS);

    // ── Step 4: Create Booking document ──────────────────────────────────────
    // this new Booking({...}) creates a new booking document with the specified details, including the userId, mallId, slotId, amount (derived from the mall's pricePerHour), status set to "payment_pending", and the calculated expiration time. The booking is then saved to the database using await booking.save().
    const booking = new Booking({
      userId,
      mallId: lockedSlot.mallId,
      slotId: lockedSlot._id,
      amount: mall.pricePerHour ?? 0,
      status: "payment_pending",
      expiresAt,
    });

    await booking.save();

    // ── Step 5: Real-time Socket.io broadcast (slotUpdated) ───────────────── 
    // thi getIO().emit("slotUpdated", {...}) emits a real-time event to all connected clients using Socket.io. The event name is "slotUpdated", and it includes the mallId, slotId, and newStatus ("booked") of the locked slot. This allows clients to update their UI in real-time to reflect the new status of the slot.
    getIO().emit("slotUpdated", {
      mallId: lockedSlot.mallId.toString(),
      slotId: lockedSlot._id.toString(),
      newStatus: "booked",
    });

    // ── Step 6: Respond ──────────────────────────────────────────────────────
    return res.status(201).json({
      success: true,
      message: "Booking initiated. Please complete payment within 20 minutes.",
      booking,
      slot: lockedSlot,
    });
  } catch (error) {
    // If an exception occurs after locking the slot, attempt a rollback
    // this if checks if the lockedSlot exists and has an _id property. If so, it attempts to roll back the slot status to "free" using Slot.findByIdAndUpdate. If the rollback fails, it logs an error message. Finally, it logs the unexpected error and responds with a 500 Internal Server Error status and a message indicating that an unexpected error occurred while creating the booking.
    if (lockedSlot && lockedSlot._id) {
      try {
        await Slot.findByIdAndUpdate(lockedSlot._id, { status: "free" });
      } catch (rollbackErr) {
        console.error("[bookingController.createBooking] Rollback failed:", rollbackErr);
      }
    }

    console.error("[bookingController.createBooking] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while creating your booking.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// getBookingById — GET /api/bookings/:id
// ─────────────────────────────────────────────────────────────────────────────
const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    // what exaclty this does populate("mallId", "name location pricePerHour") does is it tells Mongoose to replace the mallId field in the booking document with the actual mall document, but only include the name, location, and pricePerHour fields from that mall document. Similarly, populate("slotId", "slotNumber status") replaces the slotId field with the actual slot document, including only the slotNumber and status fields. This allows you to get detailed information about the associated mall and slot without having to make separate queries.
    const booking = await Booking.findById(id)
      .populate("mallId", "name location pricePerHour")
      .populate("slotId", "slotNumber status");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    // Guard rail: auto-expire if payment_pending past payment window
    await checkAndExpirePendingBooking(booking);

    return res.status(200).json({
      success: true,
      booking,
    });
  } catch (error) {
    console.error("[bookingController.getBookingById] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while fetching booking details.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// getMyBookings — GET /api/bookings/my
// ─────────────────────────────────────────────────────────────────────────────
/*
 * Protected by verifyToken.
 * Returns all bookings created by the logged-in user, populated with mall & slot,
 * sorted newest first.
 */
const getMyBookings = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. User context missing.",
      });
    }

    const bookings = await Booking.find({ userId })
      .populate("mallId", "name location pricePerHour")
      .populate("slotId", "slotNumber status")
      .sort({ createdAt: -1 });

    // Guard rail: check and update any stale payment_pending bookings
    for (const b of bookings) {
      await checkAndExpirePendingBooking(b);
    }

    return res.status(200).json({
      success: true,
      bookings: bookings || [],
    });
  } catch (error) {
    console.error("[bookingController.getMyBookings] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while retrieving your bookings.",
    });
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// getBookingQR — GET /api/bookings/:id/qr
// ─────────────────────────────────────────────────────────────────────────────

/*
 * User-authenticated. User must own the booking or be an admin.
 * Converts the booking's stored qrToken into a base64 Data URL PNG image.
 */
const getBookingQR = async (req, res) => {
  try {
    const { id } = req.params;
    // this req.user?.userId retrieves the userId from the authenticated user's context (set by the verifyToken middleware). This is used to check if the user requesting the QR code owns the booking. Similarly, req.user?.role retrieves the user's role (e.g., "admin") to allow admins to access any booking's QR code.
    //what exactly this does is it checks if the user making the request is either the owner of the booking (by comparing the booking's userId with the authenticated user's userId) or if the user has an "admin" role. If neither condition is met, it responds with a 403 Forbidden status and a message indicating that access is denied because the user does not own the booking.
    const userId = req.user?.userId;
    const userRole = req.user?.role;

    const booking = await Booking.findById(id)
      .populate("mallId", "name location pricePerHour")
      .populate("slotId", "slotNumber status");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    // Ownership check
    if (booking.userId.toString() !== userId && userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. You do not own this booking.",
      });
    }

    if (!booking.qrToken) {
      return res.status(400).json({
        success: false,
        message: "QR token has not been generated for this booking yet.",
      });
    }

    const qrImage = await generateQRCodeDataURL(booking.qrToken);

    return res.status(200).json({
      success: true,
      qrImage,
      qrToken: booking.qrToken,
      booking,
    });
  } catch (error) {
    console.error("[bookingController.getBookingQR] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while generating the QR code.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// scanEntry — POST /api/bookings/scan
// ─────────────────────────────────────────────────────────────────────────────
/*
 * Kiosk / Public gate entry & exit endpoint.
 * Body: { qrToken }
 * Verifies JWT qrToken:
 *   - If slot is currently "occupied" (or booking has entryTime without exitTime):
 *       Treats as EXIT -> sets slot to "free", booking status to "completed", stamps exitTime.
 *   - If slot is "booked" (and no entryTime):
 *       Treats as ENTRY -> sets slot to "occupied", stamps entryTime.
 *   - If slot is already "free" and booking is "completed" (or has exitTime):
 *       Rejects with "This QR has already been used."
 */
const scanEntry = async (req, res) => {
  try {
    const { qrToken } = req.body;

    if (!qrToken) {
      return res.status(400).json({
        success: false,
        message: "qrToken is required.",
      });
    }

    // 1. Verify signed JWT token
    let decoded;
    try {
      decoded = verifyBookingToken(qrToken);
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired QR token signature.",
      });
    }

    const { bookingId } = decoded;
    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "Malformed token payload (bookingId missing).",
      });
    }

    // 2. Look up booking
    const booking = await Booking.findById(bookingId)
      .populate("mallId", "name location pricePerHour");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found in the system.",
      });
    }

    // Check if cancelled or expired
    if (booking.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "This booking was cancelled.",
      });
    }

    if (booking.status === "expired") {
      return res.status(400).json({
        success: false,
        message: "This booking has expired.",
      });
    }

    // Fetch live slot document
    const slotId = booking.slotId._id || booking.slotId;
    const slot = await Slot.findById(slotId);

    if (!slot) {
      return res.status(404).json({
        success: false,
        message: "Associated parking slot not found.",
      });
    }

    // 3. Detect Exit vs Entry vs Already Used
    // Case: Already completed / used
    if (booking.status === "completed" || booking.exitTime || (slot.status === "free" && booking.entryTime)) {
      return res.status(400).json({
        success: false,
        message: "This QR has already been used.",
      });
    }

    // Case 1: EXIT (Slot is occupied and booking has entryTime)
    if (slot.status === "occupied" || booking.entryTime) {
      // Set slot to "free"
      slot.status = "free";
      await slot.save();

      // Set booking to "completed" and stamp exitTime
      booking.status = "completed";
      booking.exitTime = new Date();
      await booking.save();

      // Broadcast real-time slot update: now "free"
      const mallIdStr = booking.mallId?._id ? booking.mallId._id.toString() : booking.mallId.toString();
      getIO().emit("slotUpdated", {
        mallId: mallIdStr,
        slotId: slot._id.toString(),
        newStatus: "free",
      });

      return res.status(200).json({
        success: true,
        action: "exit",
        message: "Thank you, drive safe!",
        bookingId: booking._id,
        mallName: booking.mallId?.name || "Mall Parking",
        slotNumber: slot.slotNumber,
        entryTime: booking.entryTime,
        exitTime: booking.exitTime,
      });
    }

    // Case 2: ENTRY (Slot is "booked" and booking is "active")
    if (slot.status === "booked" && booking.status === "active") {
      // Set slot to "occupied"
      slot.status = "occupied";
      await slot.save();

      // Stamp entryTime
      booking.entryTime = new Date();
      await booking.save();

      // Broadcast real-time slot update: now "occupied"
      const mallIdStr = booking.mallId?._id ? booking.mallId._id.toString() : booking.mallId.toString();
      getIO().emit("slotUpdated", {
        mallId: mallIdStr,
        slotId: slot._id.toString(),
        newStatus: "occupied",
      });

      return res.status(200).json({
        success: true,
        action: "entry",
        message: "Entry authorized. Gate opening...",
        bookingId: booking._id,
        mallName: booking.mallId?.name || "Mall Parking",
        slotNumber: slot.slotNumber,
        entryTime: booking.entryTime,
      });
    }

    // Other unexpected state
    return res.status(400).json({
      success: false,
      message: `Cannot process QR code for slot in "${slot.status}" state and booking in "${booking.status}" state.`,
    });
  } catch (error) {
    console.error("[bookingController.scanEntry] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred during scan processing.",
    });
  }
};

module.exports = {
  createBooking,
  getBookingById,
  getMyBookings,
  getBookingQR,
  scanEntry,
};





