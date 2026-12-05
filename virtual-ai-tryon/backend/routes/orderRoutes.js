// routes/orderRoutes.js
const express = require("express");
const { requireAdmin } = require("../middleware/authmiddleware");

const Cart = require("../models/cart");
const Order = require("../models/order");
const Product = require("../models/product");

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
      const variantKey =
        raw.variantKey ||
        `${String(product._id)}__${color.trim()}__${size.trim()}`;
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

// Updates the fulfillment status of an existing order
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

    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: { status: nextStatus } },
      { new: true, runValidators: true },
    ).populate("user", "name email");

    if (!updatedOrder) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${nextStatus}.`,
      data: updatedOrder,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
