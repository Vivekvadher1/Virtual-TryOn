// routes/cartRoutes.js
const express = require("express");
const Cart  = require("../models/cart")
const Product  = require("../models/product")

const router = express.Router();

// Builds a unique variant identifier combining product ID, color, and size
function buildVariantKey(productId, color = "", size = "") {
  return `${String(productId)}__${String(color).trim()}__${String(size).trim()}`;
}

// Formats a cart document into items, total item count, and INR subtotal
function formatCartResponse(cartDoc) {
  const items = cartDoc?.items || [];
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return { items, totalItems, subtotal };
}

// Extracts the authenticated user ID from the request object
function getUserId(req) {
  return req.user?._id || req.user?.id;
}

// Fetches the current user's cart from MongoDB
router.get("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
      cart = await Cart.create({ user: userId, items: [] });
    }
    return res.status(200).json({ success: true, ...formatCartResponse(cart) });
  } catch (err) {
    next(err);
  }
});

// Adds a new variant item or increments quantity if that variant already exists
router.post("/items", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const { productId, color = "", size = "", quantity = 1 } = req.body;
    const qtyToAdd = Math.max(1, Number(quantity) || 1);

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    const variantKey = buildVariantKey(product._id, color, size);
    const imageUrl =
      product.variants?.find((v) => v.color === color)?.imageUrl ||
      product.imageUrl ||
      product.images?.[0] ||
      "";

    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
      cart = new Cart({ user: userId, items: [] });
    }

    const existingIdx = cart.items.findIndex((i) => i.variantKey === variantKey);
    if (existingIdx > -1) {
      cart.items[existingIdx].quantity += qtyToAdd;
      cart.items[existingIdx].price = product.price;
    } else {
      cart.items.push({
        variantKey,
        product: product._id,
        productName: product.name || product.title,
        color,
        size,
        price: product.price,
        imageUrl,
        quantity: qtyToAdd,
      });
    }

    await cart.save();
    return res.status(200).json({ success: true, ...formatCartResponse(cart) });
  } catch (err) {
    next(err);
  }
});

// Updates quantity for a cart variant or deletes it when quantity is zero or less
router.patch("/items/:variantKey", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const { variantKey } = req.params;
    const quantity = Number(req.body.quantity);

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.status(404).json({ success: false, message: "Cart not found." });
    }

    const idx = cart.items.findIndex((i) => i.variantKey === variantKey);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Item not in cart." });
    }

    if (quantity <= 0) {
      cart.items.splice(idx, 1);
    } else {
      cart.items[idx].quantity = quantity;
    }

    await cart.save();
    return res.status(200).json({ success: true, ...formatCartResponse(cart) });
  } catch (err) {
    next(err);
  }
});

// Removes a single variant item from the user's cart
router.delete("/items/:variantKey", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const { variantKey } = req.params;

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.status(200).json({ success: true, items: [], totalItems: 0, subtotal: 0 });
    }

    cart.items = cart.items.filter((i) => i.variantKey !== variantKey);
    await cart.save();
    return res.status(200).json({ success: true, ...formatCartResponse(cart) });
  } catch (err) {
    next(err);
  }
});

// Merges guest localStorage items into the user's MongoDB cart on login
router.put("/sync", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const incomingItems = Array.isArray(req.body.items) ? req.body.items : [];

    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
      cart = new Cart({ user: userId, items: [] });
    }

    for (const raw of incomingItems) {
      const productId = raw.productId || raw.product;
      if (!productId) continue;

      const product = await Product.findById(productId);
      if (!product) continue;

      const color = raw.color || "";
      const size = raw.size || "";
      const qty = Math.max(1, Number(raw.quantity) || 1);
      const variantKey = buildVariantKey(product._id, color, size);
      const imageUrl =
        product.variants?.find((v) => v.color === color)?.imageUrl ||
        raw.imageUrl ||
        product.imageUrl ||
        "";

      const existingIdx = cart.items.findIndex((i) => i.variantKey === variantKey);
      if (existingIdx > -1) {
        cart.items[existingIdx].quantity += qty;
        cart.items[existingIdx].price = product.price;
      } else {
        cart.items.push({
          variantKey,
          product: product._id,
          productName: product.name || product.title || raw.productName || "Item",
          color,
          size,
          price: product.price,
          imageUrl,
          quantity: qty,
        });
      }
    }

    await cart.save();
    return res.status(200).json({ success: true, ...formatCartResponse(cart) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;