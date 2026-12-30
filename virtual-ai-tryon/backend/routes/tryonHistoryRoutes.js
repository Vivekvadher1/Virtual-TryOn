const express = require("express");
const mongoose = require("mongoose");
const cloudinary = require("../config/cloudinary");
const TryOnHistory = require("../models/tryonHistory");
const { requireAuth } = require("../middleware/authmiddleware");

const router = express.Router();

// History contains personal images and revocable share data. Never cache API
// responses in browsers, reverse proxies, or intermediary CDNs.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Extracts the authenticated user ID from req.user
function getUserId(req) {
  return req.user?._id || req.user?.id;
}

// Uploads a base64 image or remote image URL to Cloudinary under virtual-tryon/history
async function uploadTryOnAsset(imageInput) {
  const normalized =
    imageInput.startsWith("data:") || /^https?:\/\//i.test(imageInput)
      ? imageInput
      : `data:image/png;base64,${imageInput}`;

  return cloudinary.uploader.upload(normalized, {
    folder: "virtual-tryon/history",
    resource_type: "image",
  });
}

// Public sharing is opt-in and uses a high-entropy token rather than a MongoDB ID.
router.get("/share/:token", async (req, res, next) => {
  try {
    const token = String(req.params.token || "");
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(404).json({ success: false, message: "Shared look not found." });
    }

    const look = await TryOnHistory.findOne({ shareToken: token })
      .select("product productName color size resultImageUrl garmentImageUrl createdAt")
      .lean();

    if (!look) {
      return res.status(404).json({ success: false, message: "Shared look not found." });
    }

    return res.status(200).json({ success: true, data: look });
  } catch (err) {
    next(err);
  }
});

// Everything below requires authentication
router.use(requireAuth);

// Saves a generated virtual try-on result to Cloudinary and MongoDB for the signed-in user
router.post("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const {
      resultImageBase64,
      resultImageUrl,
      garmentImageUrl = "",
      productId = null,
      productName = "Virtual Try-On Look",
      color = "",
      size = "",
    } = req.body;

    if (
      productId !== null &&
      productId !== undefined &&
      productId !== "" &&
      (typeof productId !== "string" || !mongoose.Types.ObjectId.isValid(productId))
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid product ID is required.",
      });
    }

    const sourceImage = resultImageBase64 || resultImageUrl;
    if (!sourceImage || typeof sourceImage !== "string") {
      return res.status(400).json({
        success: false,
        message: "A generated try-on image is required to save.",
      });
    }

    let finalUrl = resultImageUrl || "";
    let publicId = "";

    // Upload to Cloudinary if we have base64 data or an external non-Cloudinary URL
    if (resultImageBase64 || !finalUrl.includes("res.cloudinary.com")) {
      const uploadResult = await uploadTryOnAsset(sourceImage);
      finalUrl = uploadResult.secure_url;
      publicId = uploadResult.public_id;
    }

    const saved = await TryOnHistory.create({
      user: userId,
      product: productId || null,
      productName: String(productName || "Virtual Try-On Look").trim(),
      color: String(color || "").trim(),
      size: String(size || "").trim(),
      resultImageUrl: finalUrl,
      cloudinaryPublicId: publicId,
      garmentImageUrl: String(garmentImageUrl || "").trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Try-on result saved to your history.",
      data: saved,
    });
  } catch (err) {
    next(err);
  }
});

// Lists all saved try-on results for the authenticated user, newest first
router.get("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const history = await TryOnHistory.find({ user: userId })
      .select("+shareToken")
      .sort({ createdAt: -1 })
      .lean();

    const data = history.map(({ shareToken, ...item }) => ({
      ...item,
      shareToken: shareToken || null,
      isShared: Boolean(shareToken),
    }));

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
});

// Enables sharing only when the owner explicitly requests a share link.
router.post("/:id/share", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: "Saved try-on item not found." });
    }

    const entry = await TryOnHistory.findOne({
      _id: req.params.id,
      user: getUserId(req),
    }).select("+shareToken");

    if (!entry) {
      return res.status(404).json({ success: false, message: "Saved try-on item not found." });
    }

    const shareToken = entry.shareToken || entry.enableSharing();
    await entry.save();

    return res.status(200).json({
      success: true,
      message: "Share link enabled.",
      data: { shareToken },
    });
  } catch (err) {
    next(err);
  }
});

// Revokes an existing public share link immediately.
router.delete("/:id/share", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: "Saved try-on item not found." });
    }

    const entry = await TryOnHistory.findOne({
      _id: req.params.id,
      user: getUserId(req),
    }).select("+shareToken");

    if (!entry) {
      return res.status(404).json({ success: false, message: "Saved try-on item not found." });
    }

    entry.shareToken = undefined;
    await entry.save();

    return res.status(200).json({ success: true, message: "Share link revoked." });
  } catch (err) {
    next(err);
  }
});

// Deletes a single saved try-on item belonging to the authenticated user
router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Saved try-on item not found.",
      });
    }

    const userId = getUserId(req);
    const entry = await TryOnHistory.findOne({
      _id: req.params.id,
      user: userId,
    });

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Saved try-on item not found.",
      });
    }

    if (entry.cloudinaryPublicId) {
      try {
        await cloudinary.uploader.destroy(entry.cloudinaryPublicId);
      } catch {
        // Continue deleting DB record even if Cloudinary cleanup fails
      }
    }

    await entry.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Saved try-on removed.",
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
