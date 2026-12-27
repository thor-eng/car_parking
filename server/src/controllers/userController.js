/*
 * FILE:    src/controllers/userController.js
 * LAYER:   Controller
 * PURPOSE: Handles user profile retrieval and updates.
 *
 *   getProfile    — GET /api/users/me (protected: verifyToken)
 *                   Returns name, email, role, and createdAt (never password).
 *
 *   updateProfile — PUT /api/users/me (protected: verifyToken)
 *                   Updates user's name and/or password (re-hashes password with bcrypt).
 *
 * DEPENDS ON:
 *   - bcrypt
 *   - src/models/User.js
 *
 * USED BY:
 *   - src/routes/userRoutes.js
 */

const bcrypt = require("bcrypt");
const User   = require("../models/User");

// ─────────────────────────────────────────────────────────────────────────────
// getProfile — GET /api/users/me
// ─────────────────────────────────────────────────────────────────────────────
const getProfile = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. User context missing.",
      });
    }

    const user = await User.findById(userId).select("-password").lean();
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("[userController.getProfile] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while retrieving profile.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// updateProfile — PUT /api/users/me
// ─────────────────────────────────────────────────────────────────────────────
const updateProfile = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const { name, currentPassword, newPassword } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. User context missing.",
      });
    }

    const user = await User.findById(userId).select("+password");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    // 1. Update Name if provided
    if (name && typeof name === "string" && name.trim()) {
      user.name = name.trim();
    }

    // 2. Update Password if requested
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: "Current password is required to change password.",
        });
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect.",
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: "New password must be at least 6 characters long.",
        });
      }

      const saltRounds = 10;
      user.password = await bcrypt.hash(newPassword, saltRounds);
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("[userController.updateProfile] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while updating profile.",
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
};
