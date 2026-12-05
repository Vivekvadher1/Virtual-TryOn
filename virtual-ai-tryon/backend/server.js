require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const productRoutes = require("./routes/productRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const tryonRoutes = require("./routes/tryonRoutes");
const authRoutes = require("./routes/authRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const adminRoutes = require("./routes/adminRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const tryonHistoryRoutes = require("./routes/tryonRoutes");
const cloudinary = require("./config/cloudinary");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");
const { requireAuth } = require("./middleware/authmiddleware");

const app = express();

const allowedOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(",").map((origin) => origin.trim())
  : ["http://localhost:3000"];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);
app.use(express.json());

// Root status check endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Virtual AI Try-On Studio Backend is Running!",
  });
});

// Server health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// Public & domain-specific API routes
app.use("/api/products", productRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/tryon", tryonRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/admin", adminRoutes);

// Authenticated cart and order routes
app.use("/api/cart", requireAuth, cartRoutes);
app.use("/api/orders", requireAuth, orderRoutes);

// Authenticated try-on history routes
app.use("/api/tryon-history", requireAuth, tryonHistoryRoutes);

// Development-only Cloudinary connectivity check
if (process.env.NODE_ENV !== "production") {
  app.get("/api/test-cloudinary", async (req, res, next) => {
    try {
      const result = await cloudinary.api.ping();
      res.status(200).json({
        success: true,
        message: "Cloudinary connected successfully!",
        status: result.status,
      });
    } catch (error) {
      next(error);
    }
  });
}

// Test Cloudinary credentials and connectivity.
app.get("/api/test-cloudinary", async (req, res) => {
  try {
    const result = await cloudinary.api.ping();

    res.status(200).json({
      success: true,
      message: "Cloudinary connected successfully!",
      status: result.status,
    });
  } catch (error) {
    console.error("Cloudinary connection error:", error);

    res.status(500).json({
      success: false,
      message: "Cloudinary connection failed.",
      error: error.message,
      http_code: error.http_code,
    });
  }
});

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Connects to MongoDB and starts the Express HTTP server
const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();
