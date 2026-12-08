// import type { Product } from "@/types/product";

// const COMPLEMENTARY_CATEGORIES: Record<string, string[]> = {
//     tops: ["bottoms", "outerwear"],
//     bottoms: ["tops", "outerwear"],
//     outerwear: ["tops", "bottoms"],
//     dresses: ["outerwear", "tops", "bottoms"],
//     "ethnic wear": ["bottoms", "outerwear", "tops"],
// };

// export interface CombinationItem {
//     product: Product;
//     note: string;
// }

// function buildCombinationNote(
//     currentProduct: Product,
//     candidate: Product,
// ): string {
//     const currentCat = currentProduct.category?.trim().toLowerCase() ?? "";
//     const candidateCat = candidate.category?.trim().toLowerCase() ?? "";

//     if (currentCat === "tops" && candidateCat === "bottoms") {
//         return "Easy bottom pairing";
//     }
//     if (currentCat === "bottoms" && candidateCat === "tops") {
//         return "Goes great on top";
//     }
//     if (candidateCat === "outerwear") {
//         return "Nice layer on top";
//     }
//     if (currentCat === "outerwear") {
//         return "Works great underneath";
//     }
//     return "Easy outfit match";
// }

// export function getCombinationProducts(
//     currentProduct: Product,
//     allProducts: Product[],
//     limit = 3,
// ): CombinationItem[] {
//     const currentCat = currentProduct.category?.trim().toLowerCase() ?? "";
//     const currentGender = currentProduct.gender?.trim().toLowerCase() ?? "";
//     const targetCategories = COMPLEMENTARY_CATEGORIES[currentCat] ?? [];

//     const candidates = allProducts.filter((item) => item._id !== currentProduct._id);

//     const ranked = candidates.map((item, idx) => {
//         const itemCat = item.category?.trim().toLowerCase() ?? "";
//         const itemGender = item.gender?.trim().toLowerCase() ?? "";

//         const catRank = targetCategories.indexOf(itemCat);
//         const categoryScore =
//             catRank !== -1 ? (targetCategories.length - catRank) * 10 : 0;

//         const genderScore =
//             currentGender && itemGender === currentGender
//                 ? 5
//                 : itemGender === "unisex"
//                     ? 2
//                     : 0;

//         const differentCategoryBonus = itemCat !== currentCat ? 3 : 0;

//         return {
//             product: item,
//             note: buildCombinationNote(currentProduct, item),
//             score: categoryScore + genderScore + differentCategoryBonus,
//             idx,
//         };
//     });

//     ranked.sort((a, b) => {
//         if (b.score !== a.score) return b.score - a.score;
//         return a.idx - b.idx;
//     });

//     return ranked
//         .slice(0, limit)
//         .map(({ product, note }) => ({ product, note }));
// }


import type { Product } from "@/types/product";
import { getSwatchBackground } from "@/utils/colorSwatch";

const COMPLEMENTARY_CATEGORIES: Record<string, string[]> = {
    tops: ["bottoms", "outerwear"],
    bottoms: ["tops", "outerwear"],
    outerwear: ["tops", "bottoms"],
    dresses: ["outerwear", "tops", "bottoms"],
    "ethnic wear": ["bottoms", "outerwear", "tops"],
};

export interface CombinationItem {
    product: Product;
    note: string;
    matchedColor?: string;
}

interface ColorFeatures {
    hue: number;
    saturation: number;
    lightness: number;
}

interface ColorMatch {
    score: number;
    relation: "neutral" | "coordinated" | "contrast";
}

function capitalizeFirst(text: string): string {
    const trimmed = text.trim();
    if (!trimmed) return "";
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

// Converts a hexadecimal color into HSL features for color comparison.
function getColorFeatures(color: string): ColorFeatures[] {
    const background = getSwatchBackground(color);

    const hexColors = background.match(/#[0-9a-f]{6}\b/gi);

    if (!hexColors) return [];

    return hexColors.map((hex) => {
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const delta = max - min;

        let hue = 0;
        let saturation = 0;

        const lightness = (max + min) / 2;

        if (delta !== 0) {
            saturation =
                delta / (1 - Math.abs(2 * lightness - 1));

            switch (max) {
                case r:
                    hue = 60 * (((g - b) / delta) % 6);
                    break;
                case g:
                    hue = 60 * ((b - r) / delta + 2);
                    break;
                case b:
                    hue = 60 * ((r - g) / delta + 4);
                    break;
            }
        }

        return {
            hue: (hue + 360) % 360,
            saturation,
            lightness,
        };
    });
}

// Measures how well two actual product colors complement each other.
function compareColors(
    firstColor: string,
    secondColor: string,
): ColorMatch | null {
    const firstFeatures = getColorFeatures(firstColor);
    const secondFeatures = getColorFeatures(secondColor);

    if (!firstFeatures.length || !secondFeatures.length) {
        return null;
    }

    let bestMatch: ColorMatch = {
        score: 0,
        relation: "neutral",
    };

    for (const first of firstFeatures) {
        for (const second of secondFeatures) {
            const firstIsNeutral = first.saturation < 0.16;
            const secondIsNeutral = second.saturation < 0.16;

            let score: number;
            let relation: ColorMatch["relation"];

            if (firstIsNeutral && secondIsNeutral) {
                score = 6;
                relation = "neutral";
            } else if (firstIsNeutral || secondIsNeutral) {
                score = 10;
                relation = "neutral";
            } else {
                const rawDifference = Math.abs(first.hue - second.hue);
                const hueDifference = Math.min(
                    rawDifference,
                    360 - rawDifference,
                );

                if (hueDifference <= 25) {
                    score = 9;
                    relation = "coordinated";
                } else if (hueDifference <= 55) {
                    score = 8;
                    relation = "coordinated";
                } else if (hueDifference <= 95) {
                    score = 6;
                    relation = "coordinated";
                } else if (hueDifference <= 145) {
                    score = 8;
                    relation = "contrast";
                } else {
                    score = 10;
                    relation = "contrast";
                }
            }

            // Slightly favor combinations with a useful lightness difference.
            const lightnessDifference = Math.abs(
                first.lightness - second.lightness,
            );

            if (lightnessDifference > 0.2) {
                score += 1;
            }

            score = Math.min(score, 10);

            if (score > bestMatch.score) {
                bestMatch = { score, relation };
            }
        }
    }

    return bestMatch;
}

// Collects the real colors available for a product.
function getProductColors(product: Product): string[] {
    const colors = [
        ...(product.colorVariants?.map((variant) => variant.color) ?? []),
        ...(product.colors ?? []),
    ];

    return [...new Set(
        colors
            .map((color) => color.trim())
            .filter(Boolean),
    )];
}

// Finds the candidate color that best complements the selected color.
function findBestColorMatch(
    currentColor: string,
    candidateColors: string[],
): { color: string; match: ColorMatch } | null {
    let bestResult: {
        color: string;
        match: ColorMatch;
    } | null = null;

    for (const candidateColor of candidateColors) {
        const match = compareColors(currentColor, candidateColor);

        if (!match) continue;

        if (!bestResult || match.score > bestResult.match.score) {
            bestResult = {
                color: candidateColor,
                match,
            };
        }
    }

    return bestResult;
}

// Creates an explanation based on the actual color combination.
function buildCombinationNote(
    currentProduct: Product,
    candidate: Product,
    currentColor: string | null,
    matchedColor: string | undefined,
    colorMatch: ColorMatch | null,
): string {
    if (currentColor && matchedColor && colorMatch) {
        const current = currentColor.toLowerCase();
        const candidateColor = capitalizeFirst(matchedColor.toLowerCase());

        switch (colorMatch.relation) {
            case "neutral":
                return `${candidateColor} balances the ${current} tones for an easy, versatile look.`;

            case "coordinated":
                return `${candidateColor} complements ${current} for a coordinated outfit.`;

            case "contrast":
                return `${candidateColor} adds a balanced contrast to ${current}.`;
        }
    }

    const currentCat = currentProduct.category.trim().toLowerCase();
    const candidateCat = candidate.category.trim().toLowerCase();

    if (currentCat === "tops" && candidateCat === "bottoms") {
        return "A complementary bottom to complete your outfit.";
    }

    if (currentCat === "bottoms" && candidateCat === "tops") {
        return "A great top to pair with your selected bottoms.";
    }

    if (candidateCat === "outerwear") {
        return "A layering piece to bring your outfit together.";
    }

    if (currentCat === "outerwear") {
        return "A versatile piece to wear underneath your outerwear.";
    }

    return "A complementary piece for your wardrobe.";
}

export function getCombinationProducts(
    currentProduct: Product,
    allProducts: Product[],
    limit = 3,
    selectedColor?: string | null,
): CombinationItem[] {
    const currentCat = currentProduct.category?.trim().toLowerCase() ?? "";
    const currentGender = currentProduct.gender?.trim().toLowerCase() ?? "";

    const targetCategories = COMPLEMENTARY_CATEGORIES[currentCat] ?? [];

    if (!targetCategories.length || limit <= 0) {
        return [];
    }

    // Use the selected product color, falling back to its first available color.
    const currentColor =
        selectedColor?.trim() ||
        getProductColors(currentProduct)[0] ||
        null;

    const ranked = allProducts
        .map((item, idx) => {
            const itemCat = item.category?.trim().toLowerCase() ?? "";
            const itemGender = item.gender?.trim().toLowerCase() ?? "";

            // Exclude the current product and unrelated categories.
            if (
                item._id === currentProduct._id ||
                !targetCategories.includes(itemCat)
            ) {
                return null;
            }

            // Exclude products with conflicting gender classifications.
            if (
                currentGender &&
                itemGender &&
                currentGender !== "unisex" &&
                itemGender !== "unisex" &&
                currentGender !== itemGender
            ) {
                return null;
            }

            const catRank = targetCategories.indexOf(itemCat);

            const categoryScore =
                (targetCategories.length - catRank) * 10;

            const genderScore =
                currentGender && itemGender === currentGender
                    ? 5
                    : itemGender === "unisex"
                        ? 2
                        : 0;

            const candidateColors = getProductColors(item);

            const bestColorMatch = currentColor
                ? findBestColorMatch(currentColor, candidateColors)
                : null;

            const colorScore = bestColorMatch
                ? bestColorMatch.match.score * 1.5
                : 0;

            const matchedColor = bestColorMatch?.color;

            const note = buildCombinationNote(
                currentProduct,
                item,
                currentColor,
                matchedColor,
                bestColorMatch?.match ?? null,
            );

            return {
                product: item,
                note,
                matchedColor,
                score: categoryScore + genderScore + colorScore,
                idx,
            };
        })
        .filter((item) => item !== null);

    ranked.sort((a, b) => {
        if (b.score !== a.score) {
            return b.score - a.score;
        }

        return a.idx - b.idx;
    });

    return ranked
        .slice(0, limit)
        .map(({ product, note, matchedColor }) => ({
            product,
            note,
            matchedColor,
        }));
}