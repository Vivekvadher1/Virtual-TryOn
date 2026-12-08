import type { Product } from "@/types/product";

export const GENDER_OPTIONS = ["All", "Men", "Women", "Unisex"] as const;
export type GenderOption = (typeof GENDER_OPTIONS)[number];

export function filterAndSortProducts(
  products: Product[],
  options: {
    selectedCategory: string;
    selectedGender: GenderOption;
    searchTerm: string;
    sortOption: string;
  },
): Product[] {
  const { selectedCategory, selectedGender, searchTerm, sortOption } = options;
  const normalizedSearch = searchTerm.toLowerCase().trim();
  const activeGender = selectedGender.toLowerCase();

  const filtered = products.filter((product) => {
    const matchesCategory =
      selectedCategory === "All" || product.category === selectedCategory;

    const productGender = (product.gender || "Unisex").trim().toLowerCase();
    const matchesGender =
      activeGender === "all" ||
      productGender === activeGender ||
      ((activeGender === "men" || activeGender === "women") &&
        productGender === "unisex");

    const matchesSearch = product.name.toLowerCase().includes(normalizedSearch);

    return matchesCategory && matchesGender && matchesSearch;
  });

  return [...filtered].sort((a, b) => {
    switch (sortOption) {
      case "price-low-high":
        return a.price - b.price;
      case "price-high-low":
        return b.price - a.price;
      case "name-a-z":
        return a.name.localeCompare(b.name);
      default:
        return 0;
    }
  });
}

export function paginateItems<T>(
  items: T[],
  currentPage: number,
  itemsPerPage: number,
): { pageItems: T[]; safePage: number } {
  const totalPages = Math.max(1, Math.ceil(items.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;

  return {
    pageItems: items.slice(startIndex, startIndex + itemsPerPage),
    safePage,
  };
}