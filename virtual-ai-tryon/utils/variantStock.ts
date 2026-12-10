import type { Product } from "@/types/product";

export interface VariantStockEntry {
  color: string;
  size: string;
  stock: number;
}

export function getProductVariantStock(
  product?: Partial<Product> | null,
): VariantStockEntry[] {
  const raw = (product as { variantStock?: VariantStockEntry[] } | null)
    ?.variantStock;
  return Array.isArray(raw) ? raw : [];
}

export function hasTrackedVariantStock(
  product?: Partial<Product> | null,
): boolean {
  return getProductVariantStock(product).length > 0;
}

export function getVariantStockCount(
  product: Partial<Product> | null | undefined,
  color?: string | null,
  size?: string | null,
): number | null {
  const entries = getProductVariantStock(product);
  if (entries.length === 0) return null;

  const targetColor = String(color || "").trim().toLowerCase();
  const targetSize = String(size || "").trim().toLowerCase();

  const matches = entries.filter((entry) => {
    const colorMatches =
      !targetColor ||
      String(entry.color || "").trim().toLowerCase() === targetColor;
    const sizeMatches =
      !targetSize ||
      String(entry.size || "").trim().toLowerCase() === targetSize;
    return colorMatches && sizeMatches;
  });

  if (matches.length === 0) return 0;
  return matches.reduce((sum, item) => sum + Math.max(0, Number(item.stock) || 0), 0);
}

export function getTotalVariantStock(
  product?: Partial<Product> | null,
): number | null {
  const entries = getProductVariantStock(product);
  if (entries.length === 0) return null;
  return entries.reduce(
    (sum, item) => sum + Math.max(0, Number(item.stock) || 0),
    0,
  );
}