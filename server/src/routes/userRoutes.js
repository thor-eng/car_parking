/*
 * FILE:    src/routes/userRoutes.js
 * LAYER:   Routes
 * PURPOSE: User profile endpoints.
 *
 *   GET /api/users/me — get current user profile (protected: verifyToken)
 *   PUT /api/users/me — update current user profile (protected: verifyToken)
 *
 * DEPENDS ON:
 *   - express
 *   - src/middleware/authMiddleware.js      (verifyToken)
 *   - src/controllers/userController.js     (getProfile, updateProfile)
 *
 * USED BY:
 *   - src/app.js (mounted at /api/users)
 */

const express = require("express");
const { verifyToken } = require("../middleware/authMiddleware");
const { getProfile, updateProfile } = require("../controllers/userController");

const router = express.Router();

// Guard all user routes with verifyToken
router.use(verifyToken);

// GET /api/users/me — retrieve user profile
router.get("/me", getProfile);

// PUT /api/users/me — update user profile
router.put("/me", updateProfile);

module.exports = router;
