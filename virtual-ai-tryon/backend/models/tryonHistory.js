// models/TryOnHistory.js
const mongoose = require("mongoose");
const crypto = require("crypto");

const tryOnHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    productName: {
      type: String,
      default: "Virtual Try-On Look",
      trim: true,
    },
    color: {
      type: String,
      default: "",
      trim: true,
    },
    size: {
      type: String,
      default: "",
      trim: true,
    },
    resultImageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    cloudinaryPublicId: {
      type: String,
      default: "",
      trim: true,
    },
    shareToken: {
      type: String,
      default: undefined,
      select: false,
      unique: true,
      sparse: true,
    },
    garmentImageUrl: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

tryOnHistorySchema.methods.enableSharing = function () {
  this.shareToken = crypto.randomBytes(32).toString("hex");
  return this.shareToken;
};

module.exports = mongoose.model("TryOnHistory", tryOnHistorySchema);