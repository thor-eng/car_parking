/*
 * FILE:    src/routes/authRoutes.js
 * LAYER:   Route
 * PURPOSE: Declares all Express routes under the /api/auth prefix.
 *          At this stage: POST /api/auth/register and POST /api/auth/login.
 *          Future prompts will add: POST /api/auth/logout.
 *
 * DEPENDS ON:
 *   - express                          (Router)
 *   - src/controllers/authController.js (handler functions)
 *
 * USED BY:  src/app.js
 *           (mounted with app.use("/api/auth", authRoutes))
 */

const express              = require("express");
const { registerUser,
        loginUser }        = require("../controllers/authController");

// express.Router() creates a mini-app that handles only the routes defined here.
// app.js mounts this router at "/api/auth", so all paths below are relative to that prefix.
const router = express.Router();

// ── POST /api/auth/register ──────────────────────────────────────────────────
// HTTP Method : POST
// Full path   : /api/auth/register
// Middleware  : none — registration is a public endpoint; no token required
// Request body: { name: string, email: string, password: string }
// Response    :
//   201 { message: "User registered successfully", user: { _id, name, email, role, createdAt, updatedAt } }
//   400 { message: "name, email, and password are all required" }   ← missing fields
//   409 { message: "An account with that email already exists" }    ← duplicate email
//   500 { message: "Server error during registration" }             ← unexpected server error
router.post("/register", registerUser);

// ── POST /api/auth/login ─────────────────────────────────────────────────
// HTTP Method : POST
// Full path   : /api/auth/login
// Middleware  : none — login is a public endpoint; credentials are in the body
// Request body: { email: string, password: string }
// Response    :
//   200 { message: "Login successful", token: "<JWT>",
//         user: { _id, name, email, role, createdAt, updatedAt } }
//   400 { message: "email and password are required" }   ← missing fields
//   401 { message: "Invalid email or password" }         ← wrong credentials
//   500 { message: "Server error during login" }         ← unexpected error
router.post("/login", loginUser);

module.exports = router;
