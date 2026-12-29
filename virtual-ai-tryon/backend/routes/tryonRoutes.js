const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/product");
const { requireAuth } = require("../middleware/authmiddleware");
const { verifyPhotoAccessToken } = require("../utils/tryonPhotoAccess");

const router = express.Router();

let gradioPromise = null;
let activeGenerations = 0;

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const MAX_CONCURRENT_GENERATIONS = 2;
const generationAttempts = new Map();
const MAX_RATE_LIMIT_KEYS = 10000;

const ALLOWED_VIRTUAL_MODEL_URLS = new Set([
  "https://res.cloudinary.com/dtgxlzlmw/image/upload/v1795285938/Male-1.png",
  "https://res.cloudinary.com/dtgxlzlmw/image/upload/v1795285939/Male-2.png",
  "https://res.cloudinary.com/dtgxlzlmw/image/upload/v1795285940/Male-3.png",
  "https://res.cloudinary.com/dtgxlzlmw/image/upload/v1795285856/Female-1.png",
  "https://res.cloudinary.com/dtgxlzlmw/image/upload/v1795285856/Female-2.png",
  "https://res.cloudinary.com/dtgxlzlmw/image/upload/v1795285857/Female-3.png",
]);

async function optionalAuth(req, res, next) {
  if (!req.headers.authorization) return next();
  return requireAuth(req, res, next);
}

function getClientKey(req) {
  return req.ip || req.socket?.remoteAddress || "unknown";
}

// Lightweight process-local protection. For multi-instance deployments, move
// this limiter to a shared store (for example Redis) before scaling horizontally.
function limitGenerationRequests(req, res, next) {
  const now = Date.now();

  // Opportunistically remove expired entries so the map does not grow forever.
  for (const [key, entry] of generationAttempts) {
    if (now - entry.windowStartedAt >= RATE_LIMIT_WINDOW_MS) {
      generationAttempts.delete(key);
    }
  }

  const key = getClientKey(req);
  let entry = generationAttempts.get(key);

  if (!entry && generationAttempts.size >= MAX_RATE_LIMIT_KEYS) {
    const oldestKey = generationAttempts.keys().next().value;
    if (oldestKey) generationAttempts.delete(oldestKey);
  }

  if (!entry || now - entry.windowStartedAt >= RATE_LIMIT_WINDOW_MS) {
    entry = { count: 0, windowStartedAt: now };
    generationAttempts.set(key, entry);
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSeconds = Math.ceil(
      (RATE_LIMIT_WINDOW_MS - (now - entry.windowStartedAt)) / 1000,
    );

    res.set("Retry-After", String(retryAfterSeconds));
    return res.status(429).json({
      success: false,
      code: "TRYON_RATE_LIMITED",
      message: "Too many try-on requests. Please wait before trying again.",
      retryAfterSeconds,
    });
  }

  entry.count += 1;
  return next();
}

async function getGradioClient() {
  if (!gradioPromise) {
    gradioPromise = (async () => {
      const { Client, handle_file } = await import("@gradio/client");
      const client = await Client.connect("levihsu/OOTDiffusion", {
        token: process.env.HF_TOKEN || undefined,
      });
      return { client, handle_file };
    })();
  }

  try {
    return await gradioPromise;
  } catch (error) {
    // Only connection failures reset the cached promise. Prediction failures
    // should not force a new model connection on the next request.
    gradioPromise = null;
    throw error;
  }
}

function mapCategoryToBodyRegion(category = "") {
  const normalized = String(category).trim().toLowerCase();

  switch (normalized) {
    case "bottoms":
      return "Lower-body";
    case "dresses":
    case "ethnic wear":
      return "Dress";
    case "tops":
    case "outerwear":
    default:
      return "Upper-body";
  }
}

function isValidCloudinaryUrl(imageUrl) {
  if (typeof imageUrl !== "string" || imageUrl.length > 2048) return false;

  try {
    const parsedUrl = new URL(imageUrl);
    const configuredCloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();

    if (
      parsedUrl.protocol !== "https:" ||
      parsedUrl.hostname !== "res.cloudinary.com" ||
      parsedUrl.username ||
      parsedUrl.password ||
      !configuredCloud
    ) {
      return false;
    }

    return parsedUrl.pathname.startsWith(`/${configuredCloud}/image/upload/`);
  } catch {
    return false;
  }
}

function toPortraitCloudinaryUrl(imageUrl) {
  const marker = "/image/upload/";
  if (!imageUrl.includes(marker)) return imageUrl;

  const [prefix, rest] = imageUrl.split(marker);
  const cleanPublicId = rest.replace(/\.[a-zA-Z0-9]+(\?.*)?$/, "");

  return `${prefix}${marker}c_fill,g_auto,w_768,h_1024,f_jpg,q_auto,a_exif/${cleanPublicId}.jpg`;
}

// Pads landscape or square garment photos into a 3:4 portrait frame.
function toGarmentCloudinaryUrl(imageUrl) {
  const marker = "/image/upload/";
  if (!imageUrl.includes(marker)) return imageUrl;

  const [prefix, rest] = imageUrl.split(marker);
  const cleanPublicId = rest.replace(/\.[a-zA-Z0-9]+(\?.*)?$/, "");

  return `${prefix}${marker}e_trim:10/c_pad,w_768,h_1024,b_auto,f_jpg,q_auto,a_exif/${cleanPublicId}.jpg`;
}

router.post("/", optionalAuth, limitGenerationRequests, async (req, res, next) => {
  try {
    const { personImageUrl, garmentImageUrl, garmentCategory, productId, personPhotoAccessToken } =
      req.body || {};

    if (
      typeof personImageUrl !== "string" ||
      (!garmentImageUrl && !productId)
    ) {
      return res.status(400).json({
        success: false,
        code: "TRYON_REQUIRED_FIELDS",
        message: "Person image and garment image (or productId) are required.",
      });
    }

    if (productId && (typeof productId !== "string" || !mongoose.Types.ObjectId.isValid(productId))) {
      return res.status(400).json({
        success: false,
        code: "TRYON_INVALID_PRODUCT_ID",
        message: "A valid productId is required.",
      });
    }

    let resolvedGarmentUrl =
      typeof garmentImageUrl === "string" ? garmentImageUrl : "";
    let resolvedCategory =
      typeof garmentCategory === "string" ? garmentCategory : "";

    if (productId) {
      const product = await Product.findById(productId).select(
        "category image colorVariants",
      );

      if (!product) {
        return res.status(404).json({
          success: false,
          code: "TRYON_PRODUCT_NOT_FOUND",
          message: "The selected product could not be found.",
        });
      }

      if (!resolvedCategory) resolvedCategory = product.category;
      if (!resolvedGarmentUrl) {
        resolvedGarmentUrl =
          product.colorVariants?.[0]?.image || product.image || "";
      }
    }

    let parsedPersonUrl;
    try {
      parsedPersonUrl = new URL(personImageUrl);
    } catch {
      parsedPersonUrl = null;
    }

    const isUploadedPersonalPhoto = Boolean(
      parsedPersonUrl?.pathname.includes("/virtual-ai-tryon/user-photos/"),
    );

    if (isUploadedPersonalPhoto) {
      const userId = req.user?._id || req.user?.id;
      if (
        !userId ||
        !verifyPhotoAccessToken(personPhotoAccessToken, userId, personImageUrl)
      ) {
        return res.status(401).json({
          success: false,
          code: "TRYON_PERSON_PHOTO_UNAUTHORIZED",
          message: "Please upload your personal photo again before generating a try-on.",
        });
      }
    } else if (!ALLOWED_VIRTUAL_MODEL_URLS.has(personImageUrl)) {
      return res.status(400).json({
        success: false,
        code: "TRYON_INVALID_PERSON_SOURCE",
        message: "Choose one of the available virtual models or upload your personal photo.",
      });
    }

    if (
      !isValidCloudinaryUrl(personImageUrl) ||
      !isValidCloudinaryUrl(resolvedGarmentUrl)
    ) {
      return res.status(400).json({
        success: false,
        code: "TRYON_INVALID_IMAGE_URL",
        message: "Please provide valid Cloudinary image URLs.",
      });
    }

    if (activeGenerations >= MAX_CONCURRENT_GENERATIONS) {
      res.set("Retry-After", "30");
      return res.status(503).json({
        success: false,
        code: "TRYON_CAPACITY_REACHED",
        message: "Try-on generation is busy. Please try again shortly.",
      });
    }

    activeGenerations += 1;

    try {
      const formattedPersonUrl = toPortraitCloudinaryUrl(personImageUrl);
      const formattedGarmentUrl = toGarmentCloudinaryUrl(resolvedGarmentUrl);
      const bodyRegion = mapCategoryToBodyRegion(resolvedCategory);

      const { client, handle_file } = await getGradioClient();

      const result =
        bodyRegion === "Upper-body"
          ? await client.predict("/process_hd", {
              vton_img: handle_file(formattedPersonUrl),
              garm_img: handle_file(formattedGarmentUrl),
              n_samples: 1,
              n_steps: 25,
              image_scale: 2,
              seed: -1,
            })
          : await client.predict("/process_dc", {
              vton_img: handle_file(formattedPersonUrl),
              garm_img: handle_file(formattedGarmentUrl),
              category: bodyRegion,
              n_samples: 1,
              n_steps: 25,
              image_scale: 2,
              seed: -1,
            });

      const outputList = Array.isArray(result.data?.[0]) ? result.data[0] : [];
      const firstItem = outputList[0]?.image || result.data?.[0];
      const imageUrl =
        typeof firstItem === "string" ? firstItem : firstItem?.url;

      if (!firstItem || typeof imageUrl !== "string" || !imageUrl.trim()) {
        throw new Error("OOTDiffusion did not return a valid generated image.");
      }

      let parsedOutputUrl;
      try {
        parsedOutputUrl = new URL(imageUrl);
      } catch {
        parsedOutputUrl = null;
      }

      if (!parsedOutputUrl || parsedOutputUrl.protocol !== "https:") {
        throw new Error("OOTDiffusion returned an unsupported image URL.");
      }

      return res.status(200).json({
        success: true,
        message: "Virtual try-on generated successfully!",
        image: firstItem,
        imageUrl,
        data: {
          image: firstItem,
          imageUrl,
        },
      });
    } finally {
      activeGenerations = Math.max(0, activeGenerations - 1);
    }
  } catch (error) {
    console.error("Try-on generation failed:", error.message);
    const safeError = new Error(
      "Try-on generation is temporarily unavailable. Please try again.",
    );
    safeError.statusCode = 502;
    return next(safeError);
  }
});

module.exports = router;
