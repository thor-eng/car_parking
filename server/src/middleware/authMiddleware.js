/*
 * FILE:    src/middleware/authMiddleware.js
 * LAYER:   Middleware
 * PURPOSE: Exports two Express middleware functions used to protect routes:
 *
 *   1. verifyToken  — reads the JWT from the Authorization header, verifies it,
 *                     and attaches the decoded payload to req.user so downstream
 *                     route handlers know who is making the request.
 *
 *   2. verifyAdmin  — must run AFTER verifyToken in the middleware chain.
 *                     Checks that req.user.role === "admin"; rejects all others.
 *
 * DEPENDS ON:
 *   - jsonwebtoken       (npm package — jwt.verify())
 *   - JWT_SECRET         (process.env — loaded from .env by server.js at startup)
 *
 * USED BY:  (nothing yet — will be imported and applied to protected routes
 *            in future prompts, e.g. mall routes, booking routes, admin routes)
 *
 *   Example future usage in a route file:
 *     const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");
 *     router.get("/admin/stats", verifyToken, verifyAdmin, getStats);
 */

const jwt = require("jsonwebtoken");

// ─────────────────────────────────────────────────────────────────────────────
// verifyToken
// ─────────────────────────────────────────────────────────────────────────────
/*
 * verifyToken
 * ───────────
 * Protects a route by requiring a valid JWT in the Authorization header.
 *
 * Step-by-step:
 *   1. Read the Authorization header from the incoming request.
 *   2. Confirm it exists and follows the "Bearer <token>" format.
 *   3. Extract the token string (everything after "Bearer ").
 *   4. Call jwt.verify() with the server-side JWT_SECRET to validate the
 *      signature and check the expiry claim.
 *   5. Attach the decoded payload ({ userId, role, iat, exp }) to req.user
 *      so the next middleware or route handler can use it without decoding again.
 *   6. Call next() to pass control to the next function in the chain.
 *
 * If any step fails (missing header, wrong format, invalid/expired token),
 * the middleware stops the request and returns an appropriate error response —
 * next() is NOT called, so the route handler is never reached.
 *
 * Data flow:
 *   Incoming request
 *     → Authorization: Bearer <token>  (HTTP header)
 *     → jwt.verify() decodes and validates the token
 *     → decoded payload attached to req.user
 *     → next() → route handler or next middleware
 */
const verifyToken = (req, res, next) => {
  // Step 1: Read the Authorization header
  const authHeader = req.headers["authorization"];

  // Step 2: Guard — header must exist and start with "Bearer "
  // The convention is "Authorization: Bearer <jwt>" (case-sensitive "Bearer").
  // If absent or malformed, the client hasn't provided credentials at all.
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Access denied. No token provided or malformed Authorization header.",
    });
  }

  // Step 3: Isolate the token string by stripping the "Bearer " prefix (7 chars)
  const token = authHeader.split(" ")[1];

  try {
    // Step 4: Verify the token's signature using our server-side secret.
    // jwt.verify() throws if:
    //   - the signature doesn't match (token was tampered with or signed by a different secret)
    //   - the token has expired (exp claim is in the past)
    //   - the token is structurally invalid (not a valid JWT string)
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Step 5: Attach the decoded payload to the request object.
    // decoded shape: { userId: "...", role: "user"|"admin", iat: <unix>, exp: <unix> }
    // Downstream middleware and route handlers can now read req.user.userId
    // and req.user.role without touching the DB on every request.
    req.user = decoded;

    // Step 6: Hand off to the next function in the Express middleware chain
    next();
  } catch (error) {
    // jwt.verify() threw — token is invalid, expired, or tampered with.
    // 401 Unauthorized is the correct status here (not 403, which means
    // "authenticated but not permitted" — here we can't even confirm identity).
    return res.status(401).json({
      message: "Invalid or expired token. Please log in again.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// verifyAdmin
// ─────────────────────────────────────────────────────────────────────────────
/*
 * verifyAdmin
 * ───────────
 * Restricts a route to admin users only.
 * MUST be placed AFTER verifyToken in the middleware chain — it reads req.user
 * which verifyToken is responsible for populating.
 *
 * Step-by-step:
 *   1. Read req.user.role (set by verifyToken).
 *   2. If role === "admin", call next() and allow the request through.
 *   3. Otherwise respond with 403 Forbidden and stop the chain.
 *
 * 403 Forbidden (not 401) is correct here because the user IS authenticated
 * (verifyToken already confirmed that), they just lack the required permission.
 *
 * Data flow:
 *   req.user (set by verifyToken)
 *     → role check
 *     → next() if admin, 403 otherwise
 */
const verifyAdmin = (req, res, next) => {
  // req.user is guaranteed to exist here because verifyToken runs first
  // and would have halted the chain with a 401 if the token was invalid.
  if (req.user && req.user.role === "admin") {
    // User is authenticated AND is an admin — allow through
    return next();
  }

  // User is authenticated but does not have the admin role — reject
  return res.status(403).json({
    message: "Access denied. Admins only.",
  });
};

module.exports = { verifyToken, verifyAdmin };
