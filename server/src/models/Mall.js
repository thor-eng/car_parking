/*
 * FILE:    src/models/Mall.js
 * LAYER:   Data / Mongoose Model
 * PURPOSE: Defines the shape and constraints of a Mall document stored in
 *          MongoDB.  Every parking mall in the system has one Mall document
 *          that acts as the single source of truth for its metadata.
 *
 * SCHEMA FIELDS:
 *   name         – Human-readable mall name (e.g. "Phoenix Marketcity").
 *                  Required; used in UI lists and booking receipts.
 *
 *   location     – Free-text address / city description.
 *                  Required; shown to users when they pick a mall.
 *
 *   totalSlots   – Total number of parking slots the mall has.
 *                  Required; used when generating Slot documents and
 *                  computing occupancy percentages.
 *
 *   pricePerHour – Parking charge per hour in the local currency.
 *                  Optional (default 0); allows free parking malls.
 *
 *   createdAt    – UTC timestamp of when the Mall document was first saved.
 *                  Set automatically on insert; never updated thereafter.
 *
 * USED BY:
 *   - src/controllers/mallController.js  (create, list, update, delete)
 *   - src/models/Slot.js                 (mallId references this model)
 */

const mongoose = require("mongoose");

// ─────────────────────────────────────────────────────────────────────────────
// Schema definition
// ─────────────────────────────────────────────────────────────────────────────
const mallSchema = new mongoose.Schema(
  {
    // ── name ──────────────────────────────────────────────────────────────────
    // The public-facing name of the mall shown in the UI and on receipts.
    // Trimmed automatically so accidental leading/trailing whitespace never
    // sneaks into the database.
    name: {
      type: String,
      required: [true, "Mall name is required."],
      trim: true,
    },

    // ── location ──────────────────────────────────────────────────────────────
    // A plain-text address or city/area description (e.g. "Whitefield, Bangalore").
    // Kept as a simple String for now; can be migrated to GeoJSON later if
    // map-based search is needed.
    location: {
      type: String,
      required: [true, "Mall location is required."],
      trim: true,
    },

    // ── totalSlots ────────────────────────────────────────────────────────────
    // How many physical parking slots this mall has.
    // Must be a positive integer — validated with min:1 so admins cannot
    // accidentally create a mall with zero slots.
    totalSlots: {
      type: Number,
      required: [true, "Total number of slots is required."],
      min: [1, "A mall must have at least 1 slot."],
    },

    // ── pricePerHour ──────────────────────────────────────────────────────────
    // Parking charge per hour in the app's base currency unit (e.g. INR).
    // Defaults to 0 to support free parking malls without requiring the
    // admin to explicitly pass 0 in the request body.
    pricePerHour: {
      type: Number,
      default: 0,
      min: [0, "Price per hour cannot be negative."],
    },
  },
  {
    // ── timestamps option ────────────────────────────────────────────────────
    // Mongoose will automatically add two fields managed by the ODM:
    //   createdAt  – set once when the document is first inserted (insert time)
    //   updatedAt  – updated every time the document is saved / findOneAndUpdate
    //
    // Using the built-in option (rather than a manual Date field) ensures the
    // values are always correct even if code forgets to set them explicitly.
    timestamps: { createdAt: true, updatedAt: true },
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// Compile schema → model and export
// ─────────────────────────────────────────────────────────────────────────────
// mongoose.model() checks if a model named "Mall" already exists (important in
// hot-reload / test environments) and returns the cached version if so,
// otherwise compiles a new one.  The collection in MongoDB will be "malls"
// (Mongoose pluralises the model name automatically).
const Mall = mongoose.model("Mall", mallSchema);

module.exports = Mall;
