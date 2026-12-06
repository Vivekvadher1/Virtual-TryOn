// const express = require("express");

// const router = express.Router();

// let gradioPromise = null;

// async function getGradioClient() {
//   if (!gradioPromise) {
//     gradioPromise = (async () => {
//       const { Client, handle_file } = await import("@gradio/client");
//       const client = await Client.connect("yisol/IDM-VTON");
//       return { client, handle_file };
//     })();
//   }

//   try {
//     return await gradioPromise;
//   } catch (error) {
//     gradioPromise = null;
//     throw error;
//   }
// }

// function isValidCloudinaryUrl(imageUrl) {
//   try {
//     const parsedUrl = new URL(imageUrl);
//     if (
//       parsedUrl.protocol !== "https:" ||
//       parsedUrl.hostname !== "res.cloudinary.com"
//     ) {
//       return false;
//     }

//     const configuredCloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();
//     if (
//       configuredCloud &&
//       !parsedUrl.pathname.startsWith(`/${configuredCloud}/`)
//     ) {
//       return false;
//     }

//     return true;
//   } catch {
//     return false;
//   }
// }

// function toPortraitCloudinaryUrl(imageUrl) {
//   const marker = "/image/upload/";
//   if (!imageUrl.includes(marker)) return imageUrl;

//   const [prefix, rest] = imageUrl.split(marker);
//   const cleanPublicId = rest.replace(/\.[a-zA-Z0-9]+(\?.*)?$/, "");

//   return `${prefix}${marker}c_fill,g_auto,w_768,h_1024,f_jpg,q_auto,a_exif/${cleanPublicId}.jpg`;
// }

// function toGarmentCloudinaryUrl(imageUrl) {
//   const marker = "/image/upload/";
//   if (!imageUrl.includes(marker)) return imageUrl;

//   const [prefix, rest] = imageUrl.split(marker);
//   const cleanPublicId = rest.replace(/\.[a-zA-Z0-9]+(\?.*)?$/, "");

//   return `${prefix}${marker}c_limit,w_1024,h_1024,f_jpg,q_auto,a_exif/${cleanPublicId}.jpg`;
// }

// router.post("/", async (req, res, next) => {
//   try {
//     const { personImageUrl, garmentImageUrl, garmentDescription } = req.body;

//     if (!personImageUrl || !garmentImageUrl) {
//       return res.status(400).json({
//         success: false,
//         message: "Person image and garment image are required.",
//       });
//     }

//     if (
//       !isValidCloudinaryUrl(personImageUrl) ||
//       !isValidCloudinaryUrl(garmentImageUrl)
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Please provide valid Cloudinary image URLs.",
//       });
//     }

//     if (typeof garmentDescription !== "string" || !garmentDescription.trim()) {
//       return res.status(400).json({
//         success: false,
//         message: "Garment description is required.",
//       });
//     }

//     const formattedPersonUrl = toPortraitCloudinaryUrl(personImageUrl);
//     const formattedGarmentUrl = toGarmentCloudinaryUrl(garmentImageUrl);

//     const { client, handle_file } = await getGradioClient();

//     const result = await client.predict("/tryon", {
//       dict: {
//         background: handle_file(formattedPersonUrl),
//         layers: [],
//         composite: null,
//       },
//       garm_img: handle_file(formattedGarmentUrl),
//       garment_des: garmentDescription.trim(),
//       is_checked: true,
//       is_checked_crop: false,
//       denoise_steps: 30,
//       seed: 42,
//     });

//     const generatedImage = result.data?.[0];
//     const maskedImage = result.data?.[1];

//     if (!generatedImage) {
//       throw new Error("IDM-VTON did not return a generated image.");
//     }

//     const imageUrl =
//       typeof generatedImage === "string" ? generatedImage : generatedImage.url;

//     return res.status(200).json({
//       success: true,
//       message: "Virtual try-on generated successfully!",
//       image: generatedImage,
//       imageUrl,
//       maskedImage,
//       data: {
//         image: generatedImage,
//         imageUrl,
//         maskedImage,
//       },
//     });
//   } catch (error) {
//     gradioPromise = null;
//     next(error);
//   }
// });

// module.exports = router;

const express = require("express");
const Product = require("../models/product");

const router = express.Router();

let gradioPromise = null;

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
  try {
    const parsedUrl = new URL(imageUrl);
    if (
      parsedUrl.protocol !== "https:" ||
      parsedUrl.hostname !== "res.cloudinary.com"
    ) {
      return false;
    }

    const configuredCloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    if (
      configuredCloud &&
      !parsedUrl.pathname.startsWith(`/${configuredCloud}/`)
    ) {
      return false;
    }

    return true;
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

// Pads any landscape or square garment photo into a 3:4 portrait frame (768x1024)
// using its own edge background color so sleeves never get squashed or cropped
function toGarmentCloudinaryUrl(imageUrl) {
  const marker = "/image/upload/";
  if (!imageUrl.includes(marker)) return imageUrl;

  const [prefix, rest] = imageUrl.split(marker);
  const cleanPublicId = rest.replace(/\.[a-zA-Z0-9]+(\?.*)?$/, "");

  return `${prefix}${marker}e_trim:10/c_pad,w_768,h_1024,b_auto,f_jpg,q_auto,a_exif/${cleanPublicId}.jpg`;
}

router.post("/", async (req, res, next) => {
  try {
    const { personImageUrl, garmentImageUrl, garmentCategory, productId } =
      req.body;

    if (!personImageUrl || (!garmentImageUrl && !productId)) {
      return res.status(400).json({
        success: false,
        message: "Person image and garment image (or productId) are required.",
      });
    }

    // Dynamically fetch category & image from MongoDB when productId is provided
    let resolvedGarmentUrl = garmentImageUrl || "";
    let resolvedCategory = garmentCategory || "";

    if (productId) {
      const product = await Product.findById(productId).select(
        "category image colorVariants",
      );
      if (product) {
        if (!resolvedCategory) resolvedCategory = product.category;
        if (!resolvedGarmentUrl) {
          resolvedGarmentUrl =
            product.colorVariants?.[0]?.image || product.image || "";
        }
      }
    }

    if (
      !isValidCloudinaryUrl(personImageUrl) ||
      !isValidCloudinaryUrl(resolvedGarmentUrl)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid Cloudinary image URLs.",
      });
    }

    const formattedPersonUrl = toPortraitCloudinaryUrl(personImageUrl);
    const formattedGarmentUrl = toGarmentCloudinaryUrl(resolvedGarmentUrl);
    const bodyRegion = mapCategoryToBodyRegion(resolvedCategory);

    const { client, handle_file } = await getGradioClient();

    // Use /process_hd for Upper-body (preserves long sleeves, collars & jackets cleanly)
    // and /process_dc for Lower-body & Dress items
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

    if (!firstItem) {
      throw new Error("OOTDiffusion did not return a generated image.");
    }

    const imageUrl = typeof firstItem === "string" ? firstItem : firstItem.url;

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
  } catch (error) {
    gradioPromise = null;
    next(error);
  }
});

module.exports = router;
