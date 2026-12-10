// import type { Product } from "@/types/product";

// export interface ResolvedProductMedia {
//     color: string;
//     image: string;
//     imagePublicId: string;
// }

// export function getActiveProductMedia(
//     product: Pick<Product, "image" | "imagePublicId" | "colors" | "colorVariants">,
//     selectedColor?: string,
// ): ResolvedProductMedia {
//     const variants = product.colorVariants ?? [];

//     if (selectedColor) {
//         const matchedVariant = variants.find(
//             (v) => v.color.toLowerCase() === selectedColor.toLowerCase(),
//         );
//         if (matchedVariant) {
//             return {
//                 color: matchedVariant.color,
//                 image: matchedVariant.image,
//                 imagePublicId: matchedVariant.imagePublicId,
//             };
//         }
//     }

//     if (variants.length > 0) {
//         return {
//             color: variants[0].color,
//             image: variants[0].image,
//             imagePublicId: variants[0].imagePublicId,
//         };
//     }

//     return {
//         color: selectedColor || product.colors?.[0] || "Default",
//         image: product.image,
//         imagePublicId: product.imagePublicId,
//     };
// }

// export function getProductColorOptions(
//     product: Pick<Product, "colors" | "colorVariants"> | null,
// ): string[] {
//     if (!product) return [];
//     if (product.colorVariants && product.colorVariants.length > 0) {
//         return product.colorVariants.map((variant) => variant.color);
//     }
//     return product.colors ?? [];
// }

// export function matchColorOption(
//     options: string[],
//     candidate: string | null,
// ): string | null {
//     const normalized = (candidate ?? "").trim().toLowerCase();
//     if (!normalized) return null;
//     return options.find((color) => color.toLowerCase() === normalized) ?? null;
// }

import type { Product } from "@/types/product";

export interface ResolvedProductMedia {
  color: string;
  image: string;
  imagePublicId: string;
}

export interface ProductVariantStockItem {
  color: string;
  size: string;
  stock: number;
}

export function getActiveProductMedia(
  product: Pick<Product, "image" | "imagePublicId" | "colors" | "colorVariants">,
  selectedColor?: string,
): ResolvedProductMedia {
  const variants = product.colorVariants ?? [];

  if (selectedColor) {
    const matchedVariant = variants.find(
      (v) => v.color.toLowerCase() === selectedColor.toLowerCase(),
    );
    if (matchedVariant) {
      return {
        color: matchedVariant.color,
        image: matchedVariant.image,
        imagePublicId: matchedVariant.imagePublicId,
      };
    }
  }

  if (variants.length > 0) {
    return {
      color: variants[0].color,
      image: variants[0].image,
      imagePublicId: variants[0].imagePublicId,
    };
  }

  return {
    color: selectedColor || product.colors?.[0] || "Default",
    image: product.image,
    imagePublicId: product.imagePublicId,
  };
}

export function getProductColorOptions(
  product: Pick<Product, "colors" | "colorVariants"> | null,
): string[] {
  if (!product) return [];
  if (product.colorVariants && product.colorVariants.length > 0) {
    return product.colorVariants.map((variant) => variant.color);
  }
  return product.colors ?? [];
}

export function matchColorOption(
  options: string[],
  candidate: string | null,
): string | null {
  const normalized = (candidate ?? "").trim().toLowerCase();
  if (!normalized) return null;
  return options.find((color) => color.toLowerCase() === normalized) ?? null;
}

export function getStockForColorAndSize(
  product: (Product & { variantStock?: ProductVariantStockItem[] }) | null,
  color?: string | null,
  size?: string | null,
): number | null {
  const list = product?.variantStock;
  if (!Array.isArray(list) || list.length === 0) return null;

  const targetColor = (color ?? "").trim().toLowerCase();
  const targetSize = (size ?? "").trim().toLowerCase();

  return list
    .filter((entry) => {
      const colorOk =
        !targetColor || entry.color.trim().toLowerCase() === targetColor;
      const sizeOk =
        !targetSize || entry.size.trim().toLowerCase() === targetSize;
      return colorOk && sizeOk;
    })
    .reduce((sum, entry) => sum + Math.max(0, Number(entry.stock) || 0), 0);
}