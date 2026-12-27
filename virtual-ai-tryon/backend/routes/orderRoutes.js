// routes/orderRoutes.js
const express = require("express");
const mongoose = require("mongoose");
const { requireAdmin } = require("../middleware/authmiddleware");

const Cart = require("../models/cart");
const Order = require("../models/order");
const Product = require("../models/product");

const router = express.Router();

function getUserId(req) {
  return req.user?._id || req.user?.id;
}

function generateOrderNumber() {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `VAI-${Date.now().toString().slice(-5)}-${randomDigits}`;
}

function calculateDeliveryFee(subtotal) {
  return subtotal > 0 && subtotal < 1999 ? 99 : 0;
}

function findStockEntry(product, color, size) {
  const list = Array.isArray(product.variantStock) ? product.variantStock : [];
  const targetColor = String(color || "").trim().toLowerCase();
  const targetSize = String(size || "").trim().toLowerCase();

  return list.find(
    (item) =>
      String(item.color || "").trim().toLowerCase() === targetColor &&
      String(item.size || "").trim().toLowerCase() === targetSize,
  );
}

function createOrderError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Creates an order, deducts tracked stock, and clears the persisted cart atomically.
router.post("/", async (req, res, next) => {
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

  const session = await mongoose.startSession();

  try {
    let createdOrder = null;

    await session.withTransaction(async () => {
      let sourceItems = Array.isArray(clientItems) ? clientItems : [];

      // Fall back to the persisted cart when the client did not submit items.
      if (sourceItems.length === 0) {
        const dbCart = await Cart.findOne({ user: userId }).session(session);
        sourceItems = dbCart?.items || [];
      }

      if (sourceItems.length === 0) {
        throw createOrderError("Your cart is empty.", 400);
      }

      const verifiedItems = [];
      const stockDeductions = [];

      for (const raw of sourceItems) {
        const productId = raw.productId || raw.product;
        const quantity = Math.max(1, Number(raw.quantity) || 1);

        if (!productId) continue;

        const product = await Product.findById(productId).session(session);
        if (!product) {
          throw createOrderError(
            `Product not found for item "${raw.productName || productId}".`,
            404,
          );
        }

        const color = raw.color || "";
        const size = raw.size || "";

        if (
          Array.isArray(product.variantStock) &&
          product.variantStock.length > 0
        ) {
          const stockEntry = findStockEntry(product, color, size);
          const availableStock = stockEntry ? Number(stockEntry.stock) : 0;

          if (!stockEntry || availableStock < quantity) {
            const label =
              [color, size].filter(Boolean).join(" / ") || "selected variant";
            throw createOrderError(
              `Insufficient stock for "${product.name}" (${label}). Available: ${availableStock}.`,
              400,
            );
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
            (variant) =>
              variant.color?.toLowerCase() === color.toLowerCase(),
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
        throw createOrderError(
          "No valid items found to place an order.",
          400,
        );
      }

      // Conditional updates prevent stock from becoming negative under concurrent orders.
      // Throwing on a failed deduction aborts and rolls back all earlier deductions.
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
          { new: true, session },
        );

        if (!updated) {
          throw createOrderError(
            `Stock changed while placing your order for ${deduction.color} / ${deduction.size}. Please review your cart.`,
            400,
          );
        }
      }

      const subtotal = verifiedItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      );
      const deliveryFee = calculateDeliveryFee(subtotal);
      const totalAmount = subtotal + deliveryFee;

      const [order] = await Order.create(
        [
          {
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
          },
        ],
        { session },
      );

      // Cart clearing commits or rolls back with the order and stock updates.
      await Cart.updateOne(
        { user: userId },
        { $set: { items: [] } },
        { session },
      );

      createdOrder = order;
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      data: createdOrder,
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

router.patch("/:id/status", requireAdmin, async (req, res, next) => {
  try {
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

    const existingOrder = await Order.findById(req.params.id);
    if (!existingOrder) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const previousStatus = existingOrder.status;

    // Restore stock when an active order moves to Cancelled.
    if (previousStatus !== "Cancelled" && nextStatus === "Cancelled") {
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
        );
      }
    }

    existingOrder.status = nextStatus;
    await existingOrder.save();
    await existingOrder.populate("user", "name email");

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${nextStatus}.`,
      data: existingOrder,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
