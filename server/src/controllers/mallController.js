/*
 * FILE:    src/controllers/mallController.js
 * LAYER:   Controller
 * PURPOSE: Handles business logic for Mall-related HTTP requests.
 *
 *   createMall  — POST /api/admin/malls (protected: verifyToken + verifyAdmin)
 *   getMalls    — GET /api/admin/malls (protected: verifyToken + verifyAdmin)
 *   updateMall  — PUT /api/admin/malls/:id (protected: verifyToken + verifyAdmin)
 *   deleteMall  — DELETE /api/admin/malls/:id (protected: verifyToken + verifyAdmin)
 *   adjustSlots — PUT /api/admin/malls/:id/slots (protected: verifyToken + verifyAdmin)
 *
 * DEPENDS ON:
 *   - src/models/Mall.js   (Mongoose model)
 *   - src/models/Slot.js   (Mongoose model)
 *
 * USED BY:
 *   - src/routes/mallRoutes.js
 */

const Mall = require("../models/Mall");
const Slot = require("../models/Slot");
const mongoose = require("mongoose");

// ─────────────────────────────────────────────────────────────────────────────
// createMall
// ─────────────────────────────────────────────────────────────────────────────
const createMall = async (req, res) => {
  try {
    const { name, location, totalSlots, pricePerHour } = req.body;

    if (!name || !location || totalSlots === undefined || totalSlots === null) {
      return res.status(400).json({
        success: false,
        message: "name, location, and totalSlots are required.",
      });
    }

    const mallData = { name, location, totalSlots };
    if (pricePerHour !== undefined) {
      mallData.pricePerHour = pricePerHour;
    }

    const mall = new Mall(mallData);
    await mall.save();

    const slotDocs = Array.from({ length: mall.totalSlots }, (_, i) => ({
      mallId: mall._id,
      slotNumber: i + 1,
      status: "free",
    }));

    await Slot.insertMany(slotDocs);

    return res.status(201).json({
      success: true,
      message: `Mall created with ${mall.totalSlots} slot(s).`,
      mall,
      slotsCreated: mall.totalSlots,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        message: messages.join(" "),
      });
    }

    console.error("[mallController.createMall] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while creating the mall.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// getMalls
// ─────────────────────────────────────────────────────────────────────────────
const getMalls = async (req, res) => {
  try {
    const slotStats = await Slot.aggregate([
      {
        $group: {
          _id: { mallId: "$mallId", status: "$status" },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.mallId",
          statuses: {
            $push: { k: "$_id.status", v: "$count" },
          },
        },
      },
      {
        $lookup: {
          from: "malls",
          localField: "_id",
          foreignField: "_id",
          as: "mallData",
        },
      },
      { $unwind: "$mallData" },
      {
        $project: {
          _id: "$mallData._id",
          name: "$mallData.name",
          location: "$mallData.location",
          totalSlots: "$mallData.totalSlots",
          pricePerHour: "$mallData.pricePerHour",
          createdAt: "$mallData.createdAt",
          slotCounts: { $arrayToObject: "$statuses" },
        },
      },
      { $sort: { createdAt: 1 } },
    ]);

    const mallsWithStats = slotStats.map((m) => ({
      ...m,
      slotCounts: {
        free:     m.slotCounts.free     ?? 0,
        booked:   m.slotCounts.booked   ?? 0,
        occupied: m.slotCounts.occupied ?? 0,
      },
    }));

    const coveredIds = new Set(mallsWithStats.map((m) => m._id.toString()));

    const allMalls = await Mall.find({}).sort({ createdAt: 1 }).lean();
    const zeroSlotMalls = allMalls
      .filter((m) => !coveredIds.has(m._id.toString()))
      .map((m) => ({
        _id: m._id,
        name: m.name,
        location: m.location,
        totalSlots: m.totalSlots,
        pricePerHour: m.pricePerHour,
        createdAt: m.createdAt,
        slotCounts: { free: 0, booked: 0, occupied: 0 },
      }));

    const allResults = [...mallsWithStats, ...zeroSlotMalls].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );

    return res.status(200).json({
      success: true,
      malls: allResults,
    });
  } catch (error) {
    console.error("[mallController.getMalls] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while fetching malls.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// updateMall — PUT /api/admin/malls/:id
// ─────────────────────────────────────────────────────────────────────────────
/*
 * Updates name, location, and pricePerHour only. Does NOT update totalSlots.
 */
const updateMall = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, location, pricePerHour } = req.body;

    const mall = await Mall.findById(id);
    if (!mall) {
      return res.status(404).json({ success: false, message: "Mall not found." });
    }

    if (name !== undefined) mall.name = name;
    if (location !== undefined) mall.location = location;
    if (pricePerHour !== undefined) mall.pricePerHour = Number(pricePerHour);

    await mall.save();

    return res.status(200).json({
      success: true,
      message: "Mall details updated successfully.",
      mall,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(" ") });
    }

    console.error("[mallController.updateMall] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while updating the mall.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// deleteMall — DELETE /api/admin/malls/:id
// ─────────────────────────────────────────────────────────────────────────────
/*
 * Deletes the Mall document, all its Slot documents, and cancels active Bookings.
 */
const deleteMall = async (req, res) => {
  try {
    const { id } = req.params;
    const mall = await Mall.findById(id);
    if (!mall) {
      return res.status(404).json({ success: false, message: "Mall not found." });
    }

    // 1. Delete Mall document
    await Mall.findByIdAndDelete(id);

    // 2. Delete all Slot documents for this mall
    await Slot.deleteMany({ mallId: id });

    // 3. Set related active Bookings to "cancelled" if Booking model exists
    if (mongoose.models.Booking) {
      await mongoose.models.Booking.updateMany(
        { mallId: id, status: "active" },
        { $set: { status: "cancelled" } }
      );
    }

    return res.status(200).json({
      success: true,
      message: "Mall and all associated slots deleted successfully.",
    });
  } catch (error) {
    console.error("[mallController.deleteMall] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while deleting the mall.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// adjustSlots — PUT /api/admin/malls/:id/slots
// ─────────────────────────────────────────────────────────────────────────────
/*
 * Body: { newTotalSlots }
 * Increasing: adds new Slot docs starting from highest slotNumber + 1.
 * Decreasing: only removes currently "free" slots (highest slotNumber first).
 *             returns error if not enough free slots exist to satisfy reduction.
 */
const adjustSlots = async (req, res) => {
  try {
    const { id } = req.params;
    const { newTotalSlots } = req.body;

    const targetSlots = Number(newTotalSlots);
    if (newTotalSlots === undefined || isNaN(targetSlots) || targetSlots < 1) {
      return res.status(400).json({
        success: false,
        message: "newTotalSlots must be a positive number greater than or equal to 1.",
      });
    }

    const mall = await Mall.findById(id);
    if (!mall) {
      return res.status(404).json({ success: false, message: "Mall not found." });
    }

    const currentTotal = mall.totalSlots;

    if (targetSlots === currentTotal) {
      return res.status(200).json({
        success: true,
        message: "Slot count is unchanged.",
        mall,
      });
    }

    if (targetSlots > currentTotal) {
      // ── Increasing total slots ─────────────────────────────────────────────
      const slotsToAdd = targetSlots - currentTotal;

      // Find highest existing slotNumber for this mall
      const highestSlot = await Slot.findOne({ mallId: id }).sort({ slotNumber: -1 });
      const startSlotNumber = highestSlot ? highestSlot.slotNumber : 0;

      const newSlotDocs = Array.from({ length: slotsToAdd }, (_, i) => ({
        mallId: id,
        slotNumber: startSlotNumber + i + 1,
        status: "free",
      }));

      await Slot.insertMany(newSlotDocs);

      mall.totalSlots = targetSlots;
      await mall.save();

      return res.status(200).json({
        success: true,
        message: `Total slots increased to ${targetSlots}. Added ${slotsToAdd} new slot(s).`,
        mall,
      });
    } else {
      // ── Decreasing total slots ─────────────────────────────────────────────
      const slotsToRemove = currentTotal - targetSlots;

      // Find currently "free" slots for this mall, sorted highest slotNumber first
      const freeSlots = await Slot.find({ mallId: id, status: "free" }).sort({ slotNumber: -1 });

      if (freeSlots.length < slotsToRemove) {
        const safeRemovable = freeSlots.length;
        const safeMinimumTotal = currentTotal - safeRemovable;

        return res.status(400).json({
          success: false,
          message: `Cannot decrease total slots to ${targetSlots}. Only ${safeRemovable} free slot(s) can safely be removed. Safe minimum total slots: ${safeMinimumTotal}.`,
        });
      }

      // Remove the highest-numbered free slots
      const targetSlotIds = freeSlots.slice(0, slotsToRemove).map((s) => s._id);
      await Slot.deleteMany({ _id: { $in: targetSlotIds } });

      mall.totalSlots = targetSlots;
      await mall.save();

      return res.status(200).json({
        success: true,
        message: `Total slots decreased to ${targetSlots}. Removed ${slotsToRemove} free slot(s).`,
        mall,
      });
    }
  } catch (error) {
    console.error("[mallController.adjustSlots] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while adjusting slots.",
    });
  }
};
// ─────────────────────────────────────────────────────────────────────────────
// getUserMalls — GET /api/malls and GET /api/malls/search
// ─────────────────────────────────────────────────────────────────────────────
/*
 * User-authenticated endpoint.
 * Returns name, location, pricePerHour, totalSlots, and freeSlots count per mall.
 * Query params:
 *   - q: search string matching name or location
 *   - minFreeSlots: minimum number of available free slots (e.g. 5, 10)
 *   - maxPricePerHour: maximum price per hour filter
 */
const getUserMalls = async (req, res) => {
  try {
    const { q, minFreeSlots, maxPricePerHour } = req.query;

    const mallMatchFilter = {};

    // Filter by search query (name or location)
    if (q && q.trim()) {
      const searchTerm = q.trim();
      mallMatchFilter.$or = [
        { name: { $regex: searchTerm, $options: "i" } },
        { location: { $regex: searchTerm, $options: "i" } },
      ];
    }

    // Filter by maxPricePerHour if provided
    if (maxPricePerHour !== undefined && maxPricePerHour !== "" && !isNaN(Number(maxPricePerHour))) {
      mallMatchFilter.pricePerHour = { $lte: Number(maxPricePerHour) };
    }

    // 1. Fetch matching malls
    const malls = await Mall.find(mallMatchFilter).sort({ name: 1 }).lean();
    const mallIds = malls.map((m) => m._id);

    // 2. Aggregate count of "free" slots for these malls
    const freeSlotCounts = await Slot.aggregate([
      {
        $match: {
          mallId: { $in: mallIds },
          status: "free",
        },
      },
      {
        $group: {
          _id: "$mallId",
          freeSlots: { $sum: 1 },
        },
      },
    ]);

    const countMap = new Map(
      freeSlotCounts.map((item) => [item._id.toString(), item.freeSlots])
    );

    let result = malls.map((mall) => ({
      _id: mall._id,
      name: mall.name,
      location: mall.location,
      pricePerHour: mall.pricePerHour ?? 0,
      totalSlots: mall.totalSlots ?? 0,
      freeSlots: countMap.get(mall._id.toString()) ?? 0,
    }));

    // Filter by minFreeSlots if provided
    if (minFreeSlots !== undefined && minFreeSlots !== "" && !isNaN(Number(minFreeSlots))) {
      const minSlots = Number(minFreeSlots);
      result = result.filter((m) => m.freeSlots >= minSlots);
    }

    return res.status(200).json({
      success: true,
      malls: result,
    });
  } catch (error) {
    console.error("[mallController.getUserMalls] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while fetching malls.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// getMallSlots — GET /api/malls/:id/slots
// ─────────────────────────────────────────────────────────────────────────────
/*
 * User-authenticated endpoint.
 * Returns mall metadata and all Slot documents (sorted by slotNumber ascending).
 */
const getMallSlots = async (req, res) => {
  try {
    const { id } = req.params;

    const mall = await Mall.findById(id).lean();
    if (!mall) {
      return res.status(404).json({
        success: false,
        message: "Mall not found.",
      });
    }

    const slots = await Slot.find({ mallId: id })
      .sort({ slotNumber: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      mall: {
        _id: mall._id,
        name: mall.name,
        location: mall.location,
        pricePerHour: mall.pricePerHour ?? 0,
        totalSlots: mall.totalSlots ?? 0,
      },
      slots,
    });
  } catch (error) {
    console.error("[mallController.getMallSlots] Unexpected error:", error);
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while fetching slots.",
    });
  }
};

module.exports = {
  createMall,
  getMalls,
  updateMall,
  deleteMall,
  adjustSlots,
  getUserMalls,
  getMallSlots,
};


