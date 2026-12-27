/*
 * FILE:    src/models/Slot.js
 * LAYER:   Data / Mongoose Model
 * PURPOSE: Defines the shape and constraints of a Slot document stored in
 *          MongoDB.  A Slot represents one individual parking space inside a
 *          Mall.  Slots are owned by a Mall (via mallId) and their lifecycle
 *          — free → booked → occupied → free — is tracked through the status
 *          field.
 *
 * SCHEMA FIELDS:
 *   mallId       – ObjectId reference to the parent Mall document.
 *                  Required; enforces the 1-to-many relationship (Mall → Slots).
 *                  Used to filter slots by mall when users browse availability.
 *
 *   slotNumber   – Human-readable slot identifier within the mall (1, 2, 3 …).
 *                  Required; unique per mall (enforced by a compound index below).
 *                  Displayed on the booking ticket and on-screen slot map.
 *
 *   status       – Current state of the slot:
 *                    "free"     – available for booking
 *                    "booked"   – reserved but vehicle has not yet entered
 *                    "occupied" – vehicle is currently parked
 *                  Defaults to "free" so newly generated slots are immediately
 *                  bookable without an extra update step.
 *
 * USED BY:
 *   - src/controllers/mallController.js   (bulk-create slots after mall is saved)
 *   - src/controllers/bookingController.js (read/update slot status on booking)
 */

const mongoose = require("mongoose");

// ─────────────────────────────────────────────────────────────────────────────
// Schema definition
// ─────────────────────────────────────────────────────────────────────────────
const slotSchema = new mongoose.Schema(
  {
    // ── mallId ────────────────────────────────────────────────────────────────
    // Foreign key linking this slot to its parent mall.
    // ref: "Mall" tells Mongoose which model to use with .populate("mallId")
    // so API responses can embed mall details when needed.
    mallId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mall",
      required: [true, "Each slot must belong to a mall (mallId is required)."],
    },

    // ── slotNumber ────────────────────────────────────────────────────────────
    // The sequential number used to label this slot on-screen (1-based).
    // Stored as a Number (not a String) so range queries (e.g. slot 1–50) work
    // correctly without string-comparison quirks.
    slotNumber: {
      type: Number,
      required: [true, "Slot number is required."],
      min: [1, "Slot number must be a positive integer."],
    },

    // ── status ────────────────────────────────────────────────────────────────
    // Enum-constrained field that tracks the slot's lifecycle:
    //
    //   "free"     → slot is available; any user can book it
    //   "booked"   → a booking exists but the vehicle hasn't entered yet;
    //                the slot is reserved and cannot be booked by others
    //   "occupied" → vehicle checked in; slot is physically in use
    //
    // Default is "free" so bulk-generated slots are immediately bookable.
    status: {
      type: String,
      enum: {
        values: ["free", "booked", "occupied"],
        message: 'Status must be one of "free", "booked", or "occupied".',
      },
      default: "free",
    },
  },
  {
    // ── timestamps option ────────────────────────────────────────────────────
    // Adds createdAt + updatedAt managed by Mongoose.
    // updatedAt is especially useful here — it records when a slot last
    // changed state (e.g. when a booking was made or cancelled).
    timestamps: true,
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// Indexes
// ─────────────────────────────────────────────────────────────────────────────
// Compound unique index on (mallId, slotNumber):
//   - Prevents duplicate slot numbers within the same mall
//     (e.g. two slots both labelled "5" in Mall A is invalid).
//   - Also speeds up the common query: "give me all slots for mall X"
//     which uses the mallId prefix of this index.
slotSchema.index({ mallId: 1, slotNumber: 1 }, { unique: true });

// ─────────────────────────────────────────────────────────────────────────────
// Compile schema → model and export
// ─────────────────────────────────────────────────────────────────────────────
// Collection in MongoDB will be "slots" (Mongoose auto-pluralises).
const Slot = mongoose.model("Slot", slotSchema);

module.exports = Slot;
