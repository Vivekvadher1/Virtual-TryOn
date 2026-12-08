import type { Product, ProductColorVariant } from "@/types/product";

export function normalizeImageUrl(url: string): string {
  return url.replace(/^http:\/\//i, "https://");
}

export function getUniqueProductColors(product: Product | null): string[] {
  const fromVariants =
    product?.colorVariants?.map((v) => v.color.trim()) ?? [];
  const fromColors = product?.colors?.map((c) => c.trim()) ?? [];
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const color of [...fromVariants, ...fromColors]) {
    if (!color) continue;
    const key = color.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(color);
    }
  }

  return unique;
}

export function resolveActiveColorVariant(
  product: Product | null,
  selectedColor: string | null,
): ProductColorVariant | null {
  if (!product) return null;
  const variants = product.colorVariants ?? [];
  if (selectedColor && variants.length > 0) {
    const matched = variants.find(
      (v) =>
        v.color.trim().toLowerCase() === selectedColor.trim().toLowerCase(),
    );
    if (matched) return matched;
  }
  return variants[0] ?? null;
}