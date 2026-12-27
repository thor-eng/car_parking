/*
 * FILE:    src/models/User.js
 * LAYER:   Model / Database Schema
 * PURPOSE: Defines the Mongoose schema and model for a User document
 *          stored in the MongoDB "users" collection.
 *          Handles data shape and basic constraints only — no business
 *          logic, no routes.
 *
 * DEPENDS ON:
 *   - mongoose  (npm package)
 *
 * USED BY:  (nothing yet — auth controllers will import this in future prompts,
 *            e.g. src/controllers/authController.js for register/login)
 */

const mongoose = require("mongoose");

/*
 * userSchema
 * ──────────
 * Defines the shape of every document in the "users" collection.
 * Each field below includes a comment explaining its purpose and constraints.
 */
const userSchema = new mongoose.Schema(
  {
    // ── name ─────────────────────────────────────────────────────────────────
    // The user's display name (e.g. "Naveen B").
    // Required — we cannot create an account without a name.
    // Trimmed so leading/trailing whitespace from form inputs doesn't persist.
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },

    // ── email ─────────────────────────────────────────────────────────────────
    // The user's email address, used as the login identifier.
    // unique: true → MongoDB creates a unique index; duplicate emails are rejected
    //   at the DB level before any application logic even runs.
    // lowercase: true → normalises input so "User@Example.com" and "user@example.com"
    //   are treated as the same account.
    // Required — email is the primary identifier for authentication.
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    // ── password ──────────────────────────────────────────────────────────────
    // Stores the bcrypt hash of the user's password, NOT the plaintext.
    // The hashing step will happen inside the auth controller (future prompt)
    // before calling User.create().
    // select: false → Mongoose excludes this field from query results by default,
    //   so it is never accidentally sent to the client unless explicitly requested
    //   with .select("+password").
    // Required — a password is mandatory for local auth.
    password: {
      type: String,
      required: [true, "Password is required"],
      select: false,
    },

    // ── role ──────────────────────────────────────────────────────────────────
    // Controls what the user is allowed to do in the system.
    // Enum values:
    //   "user"  → regular customer: can browse malls, book slots, pay, get QR code
    //   "admin" → mall manager: can create/edit malls, manage slot counts, view analytics
    // default: "user" → new sign-ups are always regular users; admin role is
    //   assigned manually (e.g. via DB script or a future admin-only endpoint).
    role: {
      type: String,
      enum: {
        values: ["user", "admin"],
        message: 'Role must be either "user" or "admin"',
      },
      default: "user",
    },
  },

  {
    // ── timestamps ────────────────────────────────────────────────────────────
    // Passing { timestamps: true } tells Mongoose to automatically manage two
    // extra fields on every document:
    //   createdAt — set once when the document is first inserted
    //   updatedAt — updated automatically on every save/update
    // This satisfies the "createdAt" requirement without manual field definitions.
    timestamps: true,
  }
);

/*
 * mongoose.model("User", userSchema)
 * ───────────────────────────────────
 * Registers the schema as a model named "User".
 * Mongoose will use the lowercase, pluralised collection name "users" automatically.
 * Exporting the model makes it importable in controllers as:
 *   const User = require("../models/User");
 */
const User = mongoose.model("User", userSchema);

module.exports = User;
