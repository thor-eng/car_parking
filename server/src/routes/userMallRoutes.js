/*
 * FILE:    src/routes/userMallRoutes.js
 * LAYER:   Routes
 * PURPOSE: User-facing mall browsing, search, and slot grid endpoints.
 *
 *   GET /api/malls           — list malls (supports q, minFreeSlots, maxPricePerHour)
 *   GET /api/malls/search    — search malls by query params
 *   GET /api/malls/:id/slots — return all slots for a specific mall
 *
 * All routes require user authentication via verifyToken.
 *
 * DEPENDS ON:
 *   - express
 *   - src/middleware/authMiddleware.js   (verifyToken)
 *   - src/controllers/mallController.js  (getUserMalls, getMallSlots)
 *
 * USED BY:
 *   - src/app.js (mounted at /api/malls)
 */

const express = require("express");
const { verifyToken } = require("../middleware/authMiddleware");
const { getUserMalls, getMallSlots } = require("../controllers/mallController");

const router = express.Router();

// Require authenticated user token
router.use(verifyToken);

// GET /api/malls — List all malls with free slot counts and filters
router.get("/", getUserMalls);

// GET /api/malls/search — Search malls by query params
router.get("/search", getUserMalls);

// GET /api/malls/:id/slots — Get all slots for a specific mall
router.get("/:id/slots", getMallSlots);

module.exports = router;
