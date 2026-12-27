/*
 * FILE:    src/routes/mallRoutes.js
 * LAYER:   Routes
 * PURPOSE: Defines Express routes for Mall-related admin operations.
 *
 *   POST   /api/admin/malls          — create a mall + bulk-insert slots
 *   GET    /api/admin/malls          — list all malls with slot counts
 *   PUT    /api/admin/malls/:id      — update mall (name, location, pricePerHour)
 *   DELETE /api/admin/malls/:id      — delete mall, slots, cancel active bookings
 *   PUT    /api/admin/malls/:id/slots— adjust total slots (increase/decrease)
 *
 * All routes are mounted at /api/admin in app.js.
 * Every route in this file is guarded by verifyToken + verifyAdmin.
 *
 * DEPENDS ON:
 *   - express
 *   - src/middleware/authMiddleware.js   (verifyToken, verifyAdmin)
 *   - src/controllers/mallController.js  (createMall, getMalls, updateMall, deleteMall, adjustSlots)
 *
 * USED BY:
 *   - src/app.js  (app.use("/api/admin", mallRoutes))
 */

const express     = require("express");
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");
const {
  createMall,
  getMalls,
  updateMall,
  deleteMall,
  adjustSlots,
} = require("../controllers/mallController");

const router = express.Router();

// ── Protect all admin mall routes with JWT & Admin checks ───────────────────
router.use(verifyToken, verifyAdmin);

// POST /api/admin/malls  — create mall + generate slots
router.post("/malls", createMall);

// GET /api/admin/malls   — list all malls with slot counts
router.get("/malls", getMalls);

// PUT /api/admin/malls/:id — update name, location, pricePerHour
router.put("/malls/:id", updateMall);

// DELETE /api/admin/malls/:id — delete mall, slots, cancel bookings
router.delete("/malls/:id", deleteMall);

// PUT /api/admin/malls/:id/slots — adjust total slots
router.put("/malls/:id/slots", adjustSlots);

module.exports = router;
