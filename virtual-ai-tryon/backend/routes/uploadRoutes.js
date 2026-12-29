const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const cloudinary = require("../config/cloudinary");
const { requireAdmin, requireAuth } = require("../middleware/authmiddleware");
const { createPhotoAccessToken } = require("../utils/tryonPhotoAccess");

const router = express.Router();

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Cloudinary folders matching the existing folder names.
const CATEGORY_FOLDERS = {
  tops: "virtual-ai-tryon/products/Top",
  bottoms: "virtual-ai-tryon/products/Bottom",
  dresses: "virtual-ai-tryon/products/Dress",
  outerwear: "virtual-ai-tryon/products/Outwear",
  "ethnic wear": "virtual-ai-tryon/products/Ethnicwear",
};

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function resolveCloudinaryFolder(categoryInput) {
  const normalized = String(categoryInput || "tops")
    .trim()
    .toLowerCase();

  return CATEGORY_FOLDERS[normalized] || CATEGORY_FOLDERS.tops;
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "-");
    cb(null, `${Date.now()}-${safeName}`);
  },
});

function imageFileFilter(req, file, cb) {
  if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error("Only JPG, PNG, and WEBP images are allowed!");
    error.statusCode = 400;
    cb(error, false);
  }
}

const productImageUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: imageFileFilter,
});

const userPhotoUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: imageFileFilter,
});

async function removeTempFile(filePath) {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch {
    // Ignore cleanup errors if the file was already removed.
  }
}

router.post(
 
  "/image",
  requireAuth,
  requireAdmin,
  productImageUpload.single("image"),
  async (req, res, next) => {
    const tempFilePath = req.file?.path;

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select an image.",
        });
      }

      const folder = resolveCloudinaryFolder(req.body?.category);

      const result = await cloudinary.uploader.upload(tempFilePath, {
        folder,
      });

      await removeTempFile(tempFilePath);

      return res.status(200).json({
        success: true,
        message: "Image uploaded successfully!",
        folder,
        image: {
          url: result.secure_url,
          public_id: result.public_id,
        },
      });
    } catch (error) {
      await removeTempFile(tempFilePath);
      next(error);
    }
  },
);

router.post(
  "/user-photo",
  requireAuth,
  userPhotoUpload.single("photo"),
  async (req, res, next) => {
    const tempFilePath = req.file?.path;

    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a user photo.",
        });
      }

      const result = await cloudinary.uploader.upload(tempFilePath, {
        folder: "virtual-ai-tryon/user-photos",
      });

      await removeTempFile(tempFilePath);

      return res.status(200).json({
        success: true,
        message: "User photo uploaded successfully!",
        image: {
          url: result.secure_url,
          public_id: result.public_id,
        },
        photoAccessToken: createPhotoAccessToken(req.user._id, result.secure_url),
      });
    } catch (error) {
      await removeTempFile(tempFilePath);
      next(error);
    }
  },
);

router.delete("/", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const publicId = req.body?.public_id?.trim();

    if (!publicId || !publicId.startsWith("virtual-ai-tryon/")) {
      return res.status(400).json({
        success: false,
        message: "Valid Cloudinary public_id is required.",
      });
    }

    const result = await cloudinary.uploader.destroy(publicId);

    return res.status(200).json({
      success: true,
      message: "Image removed from Cloudinary.",
      result: result.result,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
