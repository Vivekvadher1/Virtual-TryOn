const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/product");
const { requireAuth } = require("../middleware/authmiddleware");

const router = express.Router();

function normalizeVariantItem(item) {
  const rawId =
    typeof item === "string"
      ? item
      : item?.productId || item?.id || item?._id || "";
  const productId = String(rawId || "").trim();

  if (!mongoose.isValidObjectId(productId)) {
    return null;
  }

  const color =
    typeof item === "object" && item?.color && String(item.color).trim()
      ? String(item.color).trim()
      : null;
  const size =
    typeof item === "object" && item?.size && String(item.size).trim()
      ? String(item.size).trim()
      : null;
  const updatedAt =
    typeof item === "object" && Number.isFinite(Number(item?.updatedAt))
      ? Number(item.updatedAt)
      : Date.now();

  return {
    productId,
    color,
    size,
    updatedAt,
  };
}

function getItemKey(item) {
  return `${item.productId}::${(item.color || "").toLowerCase()}::${(item.size || "").toLowerCase()}`;
}

async function filterValidProductItems(items) {
  const normalized = (Array.isArray(items) ? items : [])
    .map(normalizeVariantItem)
    .filter(Boolean);

  if (normalized.length === 0) {
    return [];
  }

  const candidateIds = [...new Set(normalized.map((item) => item.productId))];
  const existingProducts = await Product.find({
    _id: { $in: candidateIds },
  }).select("_id");

  const validIdSet = new Set(existingProducts.map((p) => String(p._id)));
  return normalized.filter((item) => validIdSet.has(item.productId));
}

// GET /api/wishlist
// Returns valid (auto-pruned) wishlist items for the authenticated user
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const validItems = await filterValidProductItems(req.user.wishlist);

    if (validItems.length !== (req.user.wishlist || []).length) {
      req.user.wishlist = validItems;
      await req.user.save();
    }

    return res.status(200).json({
      success: true,
      count: validItems.length,
      data: validItems,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/wishlist/sync
// Accepts { items: [...] } from localStorage and merges with server wishlist
// by newest updatedAt per (productId + color + size), pruning deleted products.
router.post("/sync", requireAuth, async (req, res, next) => {
  try {
    const incomingValid = await filterValidProductItems(req.body?.items);
    const existingValid = await filterValidProductItems(req.user.wishlist);

    const mergedMap = new Map();

    for (const item of existingValid) {
      mergedMap.set(getItemKey(item), item);
    }

    for (const item of incomingValid) {
      const key = getItemKey(item);
      const prev = mergedMap.get(key);
      if (!prev || item.updatedAt >= prev.updatedAt) {
        mergedMap.set(key, item);
      }
    }

    const mergedList = [...mergedMap.values()].sort(
      (a, b) => b.updatedAt - a.updatedAt,
    );

    req.user.wishlist = mergedList;
    await req.user.save();

    return res.status(200).json({
      success: true,
      message: "Wishlist synced successfully.",
      count: mergedList.length,
      data: mergedList,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/wishlist/toggle
// Body: { productId, color?, size?, updatedAt? }
router.post("/toggle", requireAuth, async (req, res, next) => {
  try {
    const candidate = normalizeVariantItem(req.body);
    if (!candidate) {
      return res.status(400).json({
        success: false,
        message: "Valid productId is required.",
      });
    }

    const productExists = await Product.exists({ _id: candidate.productId });
    if (!productExists) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const currentValid = await filterValidProductItems(req.user.wishlist);
    const targetKey = getItemKey(candidate);
    const exists = currentValid.some((item) => getItemKey(item) === targetKey);

    const nextWishlist = exists
      ? currentValid.filter((item) => getItemKey(item) !== targetKey)
      : [candidate, ...currentValid];

    req.user.wishlist = nextWishlist;
    await req.user.save();

    return res.status(200).json({
      success: true,
      action: exists ? "removed" : "added",
      count: nextWishlist.length,
      data: nextWishlist,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;