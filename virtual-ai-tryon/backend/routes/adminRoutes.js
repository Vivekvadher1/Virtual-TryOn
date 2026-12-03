const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/product");
const User = require("../models/user");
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

    if (String(req.user._id) === id && role !== "admin") {
      return res.status(400).json({
        success: false,
        message: "You cannot remove your own admin role.",
      });
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true },
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `User role updated to ${role}.`,
      data: updated.toSafeJSON(),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;