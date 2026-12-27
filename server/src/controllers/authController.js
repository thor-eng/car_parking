/*
 * FILE:    src/controllers/authController.js
 * LAYER:   Controller
 * PURPOSE: Handles authentication-related business logic.
 *          At this stage: user registration only.
 *          Future prompts will add: login, logout, token refresh.
 *
 * DEPENDS ON:
 *   - bcrypt              (npm package — password hashing & comparison)
 *   - jsonwebtoken        (npm package — JWT signing)
 *   - src/models/User.js  (Mongoose model for DB read/write)
 *
 * USED BY:  src/routes/authRoutes.js
 *           (authRoutes mounts this controller's functions on Express routes)
 */

const bcrypt = require("bcrypt");
const jwt    = require("jsonwebtoken");
const User   = require("../models/User");

/*
 * registerUser
 * ────────────
 * Handles POST /api/auth/register
 *
 * Step-by-step flow:
 *   1. Extract name, email, password from req.body.
 *   2. Validate that all three fields are present.
 *   3. Check if a user with the same email already exists (duplicate guard).
 *   4. Hash the plaintext password with bcrypt (cost factor 10).
 *   5. Create and save the new User document in MongoDB.
 *   6. Return the new user document — password field excluded — with 201 status.
 *
 * Data flow:
 *   Data received from POST /api/auth/register body
 *     → validated here
 *     → password hashed
 *     → passed to User.create()
 *     → saved document (minus password) returned to client
 */
const registerUser = async (req, res) => {
  try {
    // ── Step 1: Extract fields from request body ─────────────────────────────
    // Data arrives from the POST body parsed by express.json() in app.js
    const { name, email, password } = req.body;

    // ── Step 2: Presence validation ──────────────────────────────────────────
    // Mongoose required-field validation would also catch this, but checking
    // here lets us return a cleaner, more descriptive 400 before hitting the DB.
    if (!name || !email || !password) {
      return res.status(400).json({ message: "name, email, and password are all required" });
    }

    // ── Step 3: Duplicate email check ────────────────────────────────────────
    // findOne returns null if no document matches — falsy, so the if-block is skipped.
    // If a document IS found, the email is already taken and we reject early.
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "An account with that email already exists" });
    }

    // ── Step 4: Hash the password ────────────────────────────────────────────
    // bcrypt.hash(plaintext, saltRounds) is async; saltRounds = 10 is the
    // recommended balance between security and performance for most web apps.
    // We NEVER store plaintext passwords — only the hash goes into the DB.
    const hashedPassword = await bcrypt.hash(password, 10);

    // ── Step 5: Persist the new user ─────────────────────────────────────────
    // Data flow: validated fields + hashedPassword → User.create() → MongoDB "users" collection.
    // User.create() is shorthand for new User({...}).save() — runs schema validators too.
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword, // storing the hash, not the plaintext
    });
    // role defaults to "user" per the schema default — no need to pass it here.

    // ── Step 6: Respond without the password field ───────────────────────────
    // newUser.toObject() converts the Mongoose document to a plain JS object
    // so we can safely delete a property from it before sending.
    // The password field has select:false in the schema, but toObject() still
    // includes it because we just set it above — so we explicitly delete it.
    const userResponse = newUser.toObject();
    delete userResponse.password;

    // 201 Created — a new resource was successfully created
    return res.status(201).json({
      message: "User registered successfully",
      user: userResponse,
      // userResponse shape: { _id, name, email, role, createdAt, updatedAt }
    });
  } catch (error) {
    // Catch-all for unexpected errors (e.g. DB connection lost mid-request).
    // Logs server-side for debugging; client only sees a generic 500 message
    // so internal details aren't exposed.
    console.error("registerUser error:", error.message);
    return res.status(500).json({ message: "Server error during registration" });
  }
};

/*
 * loginUser
 * ─────────
 * Handles POST /api/auth/login
 *
 * Step-by-step flow:
 *   1. Extract email and password from req.body.
 *   2. Validate both fields are present.
 *   3. Look up the user by email — re-include password (select:false by default).
 *   4. If no user found, return 401 (deliberately vague to avoid user enumeration).
 *   5. Use bcrypt.compare to check the submitted plaintext against the stored hash.
 *   6. If passwords don't match, return 401 with the same vague message.
 *   7. Sign a JWT containing userId and role; expiry from JWT_EXPIRES_IN (.env).
 *   8. Return 200 with the token and safe user data (no password).
 *
 * Data flow:
 *   Data received from POST /api/auth/login body
 *     → email used to query MongoDB → user document retrieved
 *     → bcrypt compares req.body.password against user.password (hash)
 *     → jwt.sign() creates a signed token → token + user returned to client
 */
const loginUser = async (req, res) => {
  try {
    // ── Step 1: Extract credentials from request body ─────────────────────────
    // Data arrives from the POST body parsed by express.json() in app.js
    const { email, password } = req.body;

    // ── Step 2: Presence validation ──────────────────────────────────────────
    if (!email || !password) {
      return res.status(400).json({ message: "email and password are required" });
    }

    // ── Step 3: Find the user, re-including the hashed password ────────────────
    // The User schema has select:false on the password field, meaning normal
    // queries never return it. .select("+password") explicitly opts it back in
    // for this one query where we need it to run bcrypt.compare().
    const user = await User.findOne({ email }).select("+password");

    // ── Step 4: User-not-found guard ───────────────────────────────────────
    // We use the same 401 message for both "user not found" and "wrong password"
    // to prevent user-enumeration attacks (an attacker shouldn't be able to tell
    // whether an email is registered by comparing error messages).
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // ── Step 5: Compare submitted password against stored hash ───────────────
    // bcrypt.compare(plaintext, hash) is async and returns true/false.
    // It internally extracts the salt from the stored hash and re-hashes
    // the submitted password before comparing — we never store the salt separately.
    const isMatch = await bcrypt.compare(password, user.password);

    // ── Step 6: Wrong-password guard ───────────────────────────────────────
    // Same vague message as Step 4 — intentional (see note above).
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // ── Step 7: Sign the JWT ─────────────────────────────────────────────
    // jwt.sign(payload, secret, options)
    //   payload  → data embedded in the token; kept minimal to reduce token size.
    //              Only userId and role are included — enough for auth middleware
    //              to identify who the user is and what they can do.
    //   secret   → JWT_SECRET from .env; must stay server-side only.
    //   expiresIn→ JWT_EXPIRES_IN from .env ("7d" = 7 days).
    //              After expiry the token is rejected by verifyToken middleware.
    const token = jwt.sign(
      { userId: user._id, role: user.role }, // payload
      process.env.JWT_SECRET,                 // signing secret
      { expiresIn: process.env.JWT_EXPIRES_IN } // expiry option
    );

    // ── Step 8: Respond with token + safe user data ────────────────────────
    // We convert the Mongoose document to a plain object and delete the password
    // hash before sending — even though select("+password") was needed for
    // bcrypt.compare(), the hash must never leave the server.
    const userResponse = user.toObject();
    delete userResponse.password;

    // 200 OK — credentials verified, token issued
    return res.status(200).json({
      message: "Login successful",
      token,       // JWT — client stores this and sends it in Authorization header
      user: userResponse, // shape: { _id, name, email, role, createdAt, updatedAt }
    });
  } catch (error) {
    // Catch-all for unexpected server errors; internal detail not exposed to client
    console.error("loginUser error:", error.message);
    return res.status(500).json({ message: "Server error during login" });
  }
};

module.exports = { registerUser, loginUser };
