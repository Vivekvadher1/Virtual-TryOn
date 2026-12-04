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
  if (normalized === "bottoms") return "Lower-body";
  if (normalized === "dresses" || normalized === "ethnic wear") return "Dress";
  return "Upper-body";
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

function toGarmentCloudinaryUrl(imageUrl) {
  const marker = "/image/upload/";
  if (!imageUrl.includes(marker)) return imageUrl;

  const [prefix, rest] = imageUrl.split(marker);
  const cleanPublicId = rest.replace(/\.[a-zA-Z0-9]+(\?.*)?$/, "");

  return `${prefix}${marker}c_limit,w_1024,h_1024,f_jpg,q_auto,a_exif/${cleanPublicId}.jpg`;
}

router.post("/", async (req, res, next) => {
  try {
    const { personImageUrl, garmentImageUrl, garmentCategory } = req.body;

    if (!personImageUrl || !garmentImageUrl) {
      return res.status(400).json({
        success: false,
        message: "Person image and garment image are required.",
      });
    }

    if (
      !isValidCloudinaryUrl(personImageUrl) ||
      !isValidCloudinaryUrl(garmentImageUrl)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid Cloudinary image URLs.",
      });
    }

    const formattedPersonUrl = toPortraitCloudinaryUrl(personImageUrl);
    const formattedGarmentUrl = toGarmentCloudinaryUrl(garmentImageUrl);
    const bodyRegion = mapCategoryToBodyRegion(garmentCategory);

    const { client, handle_file } = await getGradioClient();

    const result = await client.predict("/process_dc", {
      vton_img: handle_file(formattedPersonUrl),
      garm_img: handle_file(formattedGarmentUrl),
      category: bodyRegion,
      n_samples: 1,
      n_steps: 20,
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
