import type { Product } from "@/types/product";

const STORAGE_KEY = "virtual_tryon_recently_viewed_v1";
const MAX_VISITED = 12;

export interface VisitedProductEntry {
    id: string;
    category?: string;
    gender?: string;
    viewedAt: number;
}

export interface RecommendedProductItem {
    product: Product;
    reason: string;
}

export function readRecentlyViewed(): VisitedProductEntry[] {
    if (typeof window === "undefined") return [];
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function recordVisitedProduct(
    product: Pick<Product, "_id" | "category" | "gender">,
): void {
    if (typeof window === "undefined" || !product._id) return;
    try {
        const existing = readRecentlyViewed().filter(
            (item) => item.id !== product._id,
        );
        const next: VisitedProductEntry[] = [
            {
                id: product._id,
                category: product.category?.trim().toLowerCase(),
                gender: product.gender?.trim().toLowerCase(),
                viewedAt: Date.now(),
            },
            ...existing,
        ].slice(0, MAX_VISITED);

        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
        // Ignore storage quota / privacy mode errors
    }
}

function buildReason(
  product: Product,
  matchedCategory: boolean,
  matchedGender: boolean,
): string {
  if (matchedCategory && matchedGender) {
    return "Fits your recent browsing vibe.";
  }
  if (matchedCategory) {
    return "Reminds me of your recent views.";
  }
  if (matchedGender && product.gender) {
    return "Nice everyday switch-up.";
  }
  return "A fresh pick for your wardrobe.";
}   

export function getRecommendedProducts(
    allProducts: Product[],
    limit = 4,
): RecommendedProductItem[] {
    const visited = readRecentlyViewed();
    const visitedIds = new Set(visited.map((v) => v.id));

    const preferredCategories = new Map<string, number>();
    const preferredGenders = new Map<string, number>();

    visited.forEach((entry, index) => {
        const recencyWeight = Math.max(1, MAX_VISITED - index);
        if (entry.category) {
            preferredCategories.set(
                entry.category,
                (preferredCategories.get(entry.category) ?? 0) + recencyWeight * 3,
            );
        }
        if (entry.gender) {
            preferredGenders.set(
                entry.gender,
                (preferredGenders.get(entry.gender) ?? 0) + recencyWeight * 2,
            );
        }
    });

    const unvisited = allProducts.filter((p) => !visitedIds.has(p._id));
    const pool = unvisited.length >= limit ? unvisited : allProducts;

    const scored = pool.map((product, originalIndex) => {
        const catKey = product.category?.trim().toLowerCase() ?? "";
        const genKey = product.gender?.trim().toLowerCase() ?? "";
        const matchedCategory = preferredCategories.has(catKey);
        const matchedGender = preferredGenders.has(genKey);
        const score =
            (preferredCategories.get(catKey) ?? 0) +
            (preferredGenders.get(genKey) ?? 0);

        return {
            product,
            catKey,
            reason: buildReason(product, matchedCategory, matchedGender),
            score,
            originalIndex,
        };
    });

    scored.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.originalIndex - b.originalIndex;
    });

    // Interleave across categories so one category doesn't take all 4 slots
    const buckets = new Map<string, typeof scored>();
    const categoryOrder: string[] = [];

    for (const item of scored) {
        const key = item.catKey || "__other__";
        if (!buckets.has(key)) {
            buckets.set(key, []);
            categoryOrder.push(key);
        }
        buckets.get(key)!.push(item);
    }

    const picked: typeof scored = [];
    const usedIds = new Set<string>();

    // First pass: take top item from each category in priority order
    for (const key of categoryOrder) {
        if (picked.length >= limit) break;
        const candidate = buckets.get(key)?.shift();
        if (candidate && !usedIds.has(candidate.product._id)) {
            picked.push(candidate);
            usedIds.add(candidate.product._id);
        }
    }

    // Second pass: fill remaining slots by highest score
    for (const item of scored) {
        if (picked.length >= limit) break;
        if (!usedIds.has(item.product._id)) {
            picked.push(item);
            usedIds.add(item.product._id);
        }
    }

    return picked.map(({ product, reason }) => ({ product, reason }));
}