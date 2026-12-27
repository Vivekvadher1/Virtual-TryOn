"use client";

interface ProductCategoryFilterProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
}

// Keep category values unchanged for existing filtering logic.
const productCategories = [
  "All",
  "Tops",
  "Bottoms",
  "Dresses",
  "Outerwear",
  "Ethnic Wear",
];

export default function ProductCategoryFilter({
  selectedCategory,
  onCategoryChange,
}: ProductCategoryFilterProps) {
  return (
    <section
      className="category-filter-section"
      aria-label="Filter products by category"
    >
      <div className="category-filter-container">
        {productCategories.map((category) => {
          const isActive = selectedCategory === category;

          return (
            <button
              key={category}
              type="button"
              className={`category-filter-btn ${isActive ? "active" : ""}`}
              aria-pressed={isActive}
              onClick={() => onCategoryChange(category)}
            >
              {category}
            </button>
          );
        })}
      </div>
    </section>
  );
}
