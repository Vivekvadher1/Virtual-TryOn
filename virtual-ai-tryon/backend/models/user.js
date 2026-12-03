const mongoose = require("mongoose");
const crypto = require("crypto");
const { type } = require("os");

const wishlistItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    color: {
      type: String,
      default: null,
      trim: true,
    },
    size: {
      type: String,
      default: null,
      trim: true,
    },
    updatedAt: {
      type: Number,
      default: () => Date.now(),
    },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    wishlist: {
      type: [wishlistItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

userSchema.statics.hashPassword = function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(plainPassword, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
};

userSchema.methods.verifyPassword = function verifyPassword(plainPassword) {
  if (!this.passwordHash || !this.passwordHash.includes(":")) return false;
  const [salt, originalHex] = this.passwordHash.split(":");
  const originalBuf = Buffer.from(originalHex, "hex");
  const derivedBuf = crypto.scryptSync(plainPassword, salt, 64);

  if (originalBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(originalBuf, derivedBuf);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role || "user",
    createdAt: this.createdAt,
  };
};

const User = mongoose.model("User", userSchema);

module.exports = User;
