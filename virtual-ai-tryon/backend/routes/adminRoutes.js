const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/product");
const User = require("../models/user");
const AdminRoleGuard = require("../models/adminRoleGuard");
const { requireAuth, requireAdmin } = require("../middleware/authmiddleware");

const router = express.Router();

router.use(requireAuth, requireAdmin);

// GET /api/admin/stats
router.get("/stats", async (req, res, next) => {
  try {
    const [totalProducts, totalUsers, adminUsers, categoryBreakdown, recentProducts] =
      await Promise.all([
        Product.countDocuments(),
        User.countDocuments(),
        User.countDocuments({ role: "admin" }),
        Product.aggregate([
          { $group: { _id: "$category", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
        Product.find()
          .sort({ createdAt: -1 })
          .limit(5)
          .select("name category price image colorVariants createdAt"),
      ]);

    return res.status(200).json({
      success: true,
      data: {
        totalProducts,
        totalUsers,
        adminUsers,
        categoryBreakdown: categoryBreakdown.map((item) => ({
          category: item._id,
          count: item.count,
        })),
        recentProducts,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/users
router.get("/users", async (req, res, next) => {
  try {
    const users = await User.find()
      .sort({ createdAt: -1 })
      .select("name email role createdAt");

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users.map((u) => u.toSafeJSON()),
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/admin/users/:id/role
router.patch("/users/:id/role", async (req, res, next) => {
  try {
    const { id } = req.params;
    const role = String(req.body?.role || "").trim();

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be either 'user' or 'admin'.",
      });
    }

    const targetId = new mongoose.Types.ObjectId(id);
    if (req.user._id.equals(targetId) && role !== "admin") {
      return res.status(400).json({
        success: false,
        message: "You cannot remove your own admin role.",
      });
    }

    // Ensure the shared guard exists before opening the transaction.
    // Its version update below serializes role changes across concurrent requests.
    await AdminRoleGuard.updateOne(
      { _id: "global" },
      { $setOnInsert: { version: 0 } },
      { upsert: true },
    );

    const session = await mongoose.startSession();
    let updated;

    try {
      await session.withTransaction(async () => {
        await AdminRoleGuard.updateOne(
          { _id: "global" },
          { $inc: { version: 1 } },
          { session },
        );

        // The caller may have been demoted after requireAdmin ran.
        // Re-check the actor inside the serialized transaction.
        const actingAdmin = await User.findById(req.user._id)
          .select("role")
          .session(session);

        if (!actingAdmin || actingAdmin.role !== "admin") {
          const error = new Error("Admin access is no longer available.");
          error.statusCode = 403;
          throw error;
        }

        const current = await User.findById(targetId).session(session);
        if (!current) {
          const error = new Error("User not found.");
          error.statusCode = 404;
          throw error;
        }

        if (current.role === "admin" && role !== "admin") {
          const adminCount = await User.countDocuments({ role: "admin" }).session(
            session,
          );

          if (adminCount <= 1) {
            const error = new Error(
              "The last administrator cannot be demoted. Promote another user first.",
            );
            error.statusCode = 409;
            throw error;
          }
        }

        current.role = role;
        await current.save({ session });
        updated = current;
      });
    } finally {
      await session.endSession();
    }

    return res.status(200).json({
      success: true,
      message: `User role updated to ${role}.`,
      data: updated.toSafeJSON(),
    });
  } catch (error) {
    if (
      error.statusCode === 403 ||
      error.statusCode === 404 ||
      error.statusCode === 409
    ) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
});

module.exports = router;
