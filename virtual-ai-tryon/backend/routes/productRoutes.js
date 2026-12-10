const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/product");
const cloudinary = require("../config/cloudinary");
const { requireAdmin, requireAuth } = require("../middleware/authmiddleware");

const router = express.Router();

// Helper: delete an image from Cloudinary safely
async function destroyCloudinaryAsset(publicId) {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error(
      `Failed to delete Cloudinary asset (${publicId}):`,
      error.message,
    );
  }
}

// Helper: sanitize and merge duplicate { color, size } entries in variantStock
function normalizeVariantStock(rawList) {
  if (!Array.isArray(rawList)) return [];

  const merged = new Map();
  for (const entry of rawList) {
    if (!entry || typeof entry !== "object") continue;
    const color = String(entry.color || "").trim();
    const size = String(entry.size || "").trim();
    const stock = Number(entry.stock);

    if (!color || !size) continue;
    if (!Number.isFinite(stock) || stock < 0) {
      throw new Error(
        `Invalid stock value for ${color} / ${size}. Stock must be 0 or greater.`,
      );
    }

    const key = `${color.toLowerCase()}__${size.toLowerCase()}`;
    const existing = merged.get(key);
    if (existing) {
      existing.stock += Math.floor(stock);
    } else {
      merged.set(key, {
        color,
        size,
        stock: Math.floor(stock),
      });
    }
  }

  return Array.from(merged.values());
}

// GET /api/products
// Supports optional ?category=, ?gender=, ?search=, ?sort=
router.get("/", async (req, res, next) => {
  try {
    const { category, gender, search, sort } = req.query;
    const filter = {};

    if (category && category !== "All") {
      filter.category = category;
    }

    if (gender && gender !== "All") {
      filter.gender = gender;
    }

    if (typeof search === "string" && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { description: { $regex: escaped, $options: "i" } },
        { category: { $regex: escaped, $options: "i" } },
      ];
    }

    let sortOption = { createdAt: -1 };
    if (sort === "price-asc") sortOption = { price: 1 };
    if (sort === "price-desc") sortOption = { price: -1 };
    if (sort === "newest") sortOption = { createdAt: -1 };

    const products = await Product.find(filter).sort(sortOption);

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/products/:id
router.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/products
router.post("/", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const {
      name,
      category,
      price,
      image,
      imagePublicId,
      description,
      sizes,
      colors,
      gender,
      colorVariants,
      varientStock,
    } = req.body;

    const normalizedStock = normalizeVariantStock(varientStock);

    const newProduct = await Product.create({
      name,
      category,
      price,
      image,
      imagePublicId,
      description,
      sizes,
      colors,
      gender,
      colorVariants,
      variantStock: normalizedStock,
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: newProduct,
    });
  } catch (error) {
    if (error.message?.startsWith("Invalid stock value")) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
});

// PUT /api/products/:id
// Update product fields or colorVariants and remove replaced Cloudinary images
router.put("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const existing = await Product.findById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const allowedFields = [
      "name",
      "category",
      "price",
      "image",
      "imagePublicId",
      "description",
      "sizes",
      "colors",
      "gender",
      "colorVariants",
      "variantStock",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = field === "variantStock"
            ? normalizeVariantStock(req.body[field])
            : req.body[field];
      }
    }

    // Track old Cloudinary assets that are no longer referenced
    const assetsToDelete = [];
    if (
      updates.imagePublicId &&
      existing.imagePublicId &&
      updates.imagePublicId !== existing.imagePublicId
    ) {
      assetsToDelete.push(existing.imagePublicId);
    }

    if (Array.isArray(updates.colorVariants)) {
      const nextIds = new Set(
        updates.colorVariants.map((v) => v.imagePublicId).filter(Boolean),
      );
      for (const oldVariant of existing.colorVariants || []) {
        if (
          oldVariant.imagePublicId &&
          !nextIds.has(oldVariant.imagePublicId)
        ) {
          assetsToDelete.push(oldVariant.imagePublicId);
        }
      }
    }

    const updatedProduct = await Product.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    await Promise.all(assetsToDelete.map(destroyCloudinaryAsset));

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: updatedProduct,
    });
  } catch (error) {
    if (error.message?.startsWith("Invalid stock value")) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
});

// DELETE /api/products/:id
// Delete product from MongoDB and clean up all associated Cloudinary images
router.delete("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const publicIds = new Set();
    if (product.imagePublicId) publicIds.add(product.imagePublicId);
    for (const variant of product.colorVariants || []) {
      if (variant.imagePublicId) publicIds.add(variant.imagePublicId);
    }

    await Promise.all([...publicIds].map(destroyCloudinaryAsset));

    return res.status(200).json({
      success: true,
      message: "Product and associated images deleted successfully",
      data: { id: product._id },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
