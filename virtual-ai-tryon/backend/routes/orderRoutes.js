// routes/orderRoutes.js
const express = require("express");
const { requireAdmin } = require("../middleware/authmiddleware");

const Cart = require("../models/cart");
const Order = require("../models/order");
const Product = require("../models/product");
const mongoose = require("mongoose");

const router = express.Router();

// Extracts authenticated user ID regardless of whether auth middleware sets _id or id
function getUserId(req) {
  return req.user?._id || req.user?.id;
}

// Generates a readable unique order number for display and tracking
function generateOrderNumber() {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `VAI-${Date.now().toString().slice(-5)}-${randomDigits}`;
}

// Calculates delivery fee using the same free-shipping threshold as the cart UI
function calculateDeliveryFee(subtotal) {
  return subtotal > 0 && subtotal < 1999 ? 99 : 0;
}

// Finds the stock entry matching a product's color and size (case-insensitive)
function findStockEntry(product, color, size) {
  const list = Array.isArray(product.variantStock) ? product.variantStock : [];
  const targetColor = String(color || "")
    .trim()
    .toLowerCase();
  const targetSize = String(size || "")
    .trim()
    .toLowerCase();

  return list.find(
    (item) =>
      String(item.color || "")
        .trim()
        .toLowerCase() === targetColor &&
      String(item.size || "")
        .trim()
        .toLowerCase() === targetSize,
  );
}

// Creates a new order from submitted items or the user's persisted MongoDB cart
router.post("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const {
      shippingAddress,
      paymentMethod = "COD",
      items: clientItems,
    } = req.body;

    if (
      !shippingAddress?.fullName?.trim() ||
      !shippingAddress?.phone?.trim() ||
      !shippingAddress?.addressLine1?.trim() ||
      !shippingAddress?.city?.trim() ||
      !shippingAddress?.state?.trim() ||
      !shippingAddress?.postalCode?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required shipping address fields.",
      });
    }

    let sourceItems = Array.isArray(clientItems) ? clientItems : [];

    // Fallback to stored DB cart if client didn't pass items explicitly
    if (sourceItems.length === 0) {
      const dbCart = await Cart.findOne({ user: userId });
      sourceItems = dbCart?.items || [];
    }

    if (sourceItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    const verifiedItems = [];
    const stockDeductions = [];

    for (const raw of sourceItems) {
      const productId = raw.productId || raw.product;
      const quantity = Math.max(1, Number(raw.quantity) || 1);

      if (!productId) continue;
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product not found for item "${raw.productName || productId}".`,
        });
      }

      const color = raw.color || "";
      const size = raw.size || "";

      // Enforce per-size and per-color stock when variantStock entries exist
      if (
        Array.isArray(product.variantStock) &&
        product.variantStock.length > 0
      ) {
        const stockEntry = findStockEntry(product, color, size);
        const availableStock = stockEntry ? Number(stockEntry.stock) : 0;

        if (!stockEntry || availableStock < quantity) {
          const label =
            [color, size].filter(Boolean).join(" / ") || "selected variant";
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for "${product.name}" (${label}). Available: ${availableStock}.`,
          });
        }

        stockDeductions.push({
          productId: product._id,
          color: stockEntry.color,
          size: stockEntry.size,
          quantity,
        });
      }

      const variantKey =
        raw.variantKey || `${String(product._id)}__${color}__${size}`;
      const imageUrl =
        product.colorVariants?.find(
          (v) => v.color?.toLowerCase() === color.toLowerCase(),
        )?.image ||
        raw.imageUrl ||
        product.image ||
        "";

      verifiedItems.push({
        variantKey,
        product: product._id,
        productName: product.name,
        color,
        size,
        price: Number(product.price) || 0,
        imageUrl,
        quantity,
      });
    }

    if (verifiedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid items found to place an order.",
      });
    }

    // Atomically decrement per-color, per-size stock where tracked
    const appliedDeductions = [];
    for (const deduction of stockDeductions) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: deduction.productId,
          variantStock: {
            $elemMatch: {
              color: deduction.color,
              size: deduction.size,
              stock: { $gte: deduction.quantity },
            },
          },
        },
        {
          $inc: { "variantStock.$.stock": -deduction.quantity },
        },
        { new: true },
      );

      if (!updated) {
        // Roll back earlier deductions in this request if a concurrent order won the stock
        for (const prev of appliedDeductions) {
          await Product.findOneAndUpdate(
            {
              _id: prev.productId,
              "variantStock.color": prev.color,
              "variantStock.size": prev.size,
            },
            {
              $inc: { "variantStock.$.stock": prev.quantity },
            },
          );
        }

        return res.status(400).json({
          success: false,
          message: `Stock changed while placing your order for ${deduction.color} / ${deduction.size}. Please review your cart.`,
        });
      }

      appliedDeductions.push(deduction);
    }

    const subtotal = verifiedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
    const deliveryFee = calculateDeliveryFee(subtotal);
    const totalAmount = subtotal + deliveryFee;

    const order = await Order.create({
      user: userId,
      orderNumber: generateOrderNumber(),
      items: verifiedItems,
      shippingAddress: {
        fullName: shippingAddress.fullName.trim(),
        phone: shippingAddress.phone.trim(),
        addressLine1: shippingAddress.addressLine1.trim(),
        addressLine2: (shippingAddress.addressLine2 || "").trim(),
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        postalCode: shippingAddress.postalCode.trim(),
        country: (shippingAddress.country || "India").trim(),
      },
      paymentMethod: ["COD", "UPI", "CARD"].includes(paymentMethod)
        ? paymentMethod
        : "COD",
      subtotal,
      deliveryFee,
      totalAmount,
      status: "Placed",
    });

    // Clear the user's persisted MongoDB cart after order placement
    await Cart.findOneAndUpdate({ user: userId }, { $set: { items: [] } });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      data: order,
    });
  } catch (err) {
    next(err);
  }
});

// Lists all orders placed by the authenticated user, newest first
router.get("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const orders = await Order.find({ user: userId }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (err) {
    next(err);
  }
});

// Lists all orders across customers for admin management, newest first
router.get("/admin", requireAdmin, async (req, res, next) => {
  try {
    const orders = await Order.find({})
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (err) {
    next(err);
  }
});

// Updates fulfillment status and restores tracked inventory at most once per order.
router.patch("/:id/status", requireAdmin, async (req, res, next) => {
  const allowedStatuses = [
    "Placed",
    "Confirmed",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];
  const nextStatus = String(req.body.status || "").trim();

  if (!allowedStatuses.includes(nextStatus)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order status value.",
    });
  }

  const session = await mongoose.startSession();

  try {
    let updatedOrder = null;

    await session.withTransaction(async () => {
      const existingOrder = await Order.findById(req.params.id).session(
        session,
      );

      if (!existingOrder) {
        const error = new Error("Order not found.");
        error.statusCode = 404;
        throw error;
      }

      const previousStatus = existingOrder.status;

      // Older cancelled orders predate the inventoryRestored flag.
      // Their previous cancellation already ran the legacy restoration path,
      // so mark them as restored without incrementing stock again.
      if (previousStatus === "Cancelled" && !existingOrder.inventoryRestored) {
        existingOrder.inventoryRestored = true;
      }

      // Restore stock only on the first transition into Cancelled.
      // The flag and all stock increments commit or roll back together.
      if (
        previousStatus !== "Cancelled" &&
        nextStatus === "Cancelled" &&
        !existingOrder.inventoryRestored
      ) {
        for (const item of existingOrder.items || []) {
          if (!item.product || !item.color || !item.size) continue;

          await Product.findOneAndUpdate(
            {
              _id: item.product,
              "variantStock.color": item.color,
              "variantStock.size": item.size,
            },
            {
              $inc: { "variantStock.$.stock": Number(item.quantity) || 1 },
            },
            { new: true, session },
          );
        }

        existingOrder.inventoryRestored = true;
      }

      existingOrder.status = nextStatus;
      await existingOrder.save({ session });
      updatedOrder = existingOrder;
    });

    await updatedOrder.populate("user", "name email");

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${nextStatus}.`,
      data: updatedOrder,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }

    return next(err);
  } finally {
    await session.endSession();
  }
});

module.exports = router;
    