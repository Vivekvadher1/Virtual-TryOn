"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import type { Product } from "@/types/product";
import { getSwatchBackground } from "@/utils/colorSwatch";
import {
  normalizeImageUrl,
  resolveActiveColorVariant,
  getUniqueProductColors,
} from "@/utils/tryOnCatalog";

const CATEGORY_TABS = [
  { label: "All", matches: [] },
  { label: "Tops", matches: ["top", "tops"] },
  { label: "Bottoms", matches: ["bottom", "bottoms"] },
  { label: "Dresses", matches: ["dress", "dresses"] },
  { label: "Outerwear", matches: ["outerwear", "outwear", "outer"] },
  { label: "Ethnic Wear", matches: ["ethnicwear", "ethnic wear", "ethnic"] },
] as const;

interface TryOnGarmentLibraryProps {
  products: Product[];
  selectedProduct: Product | null;
  selectedColor: string | null;
  selectedSize: string | null;
  loading: boolean;
  error: string;
  isGenerating: boolean;
  onSelectProduct: (product: Product) => void;
  onSelectColor: (color: string) => void;
  onSelectSize: (size: string) => void;
  onRetry: () => void;
}

export default function TryOnGarmentLibrary({
  products,
  selectedProduct,
  selectedColor,
  selectedSize,
  loading,
  error,
  isGenerating,
  onSelectProduct,
  onSelectColor,
  onSelectSize,
  onRetry,
}: TryOnGarmentLibraryProps) {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [searchTerm, setSearchTerm] = useState("");

  const visibleProducts = useMemo(() => {
    const tab = CATEGORY_TABS.find((item) => item.label === activeCategory);

    const query = searchTerm.trim().toLowerCase();

    return products.filter((product) => {
      const category = product.category.trim().toLowerCase();

      const categoryMatch =
        !tab ||
        tab.matches.length === 0 ||
        tab.matches.some(
          (value) => category === value || category.includes(value),
        );

      const searchMatch =
        !query ||
        `${product.name} ${product.category} ${product.description}`
          .toLowerCase()
          .includes(query);

      return categoryMatch && searchMatch;
    });
  }, [products, activeCategory, searchTerm]);

  const colors = getUniqueProductColors(selectedProduct);
  const activeVariant = resolveActiveColorVariant(
    selectedProduct,
    selectedColor,
  );

  const selectedImage = selectedProduct
    ? normalizeImageUrl(activeVariant?.image || selectedProduct.image)
    : "";

  const activeColor = selectedColor || activeVariant?.color || "";

  return (
    <section className="tryon-garment-library" aria-label="Garment library">
      <div className="tryon-library-heading">
        <div className="tryon-library-heading-copy">
          <span className="tryon-panel-kicker">THE COLLECTION</span>
          <h2>Choose a garment</h2>
          <p>Select a piece to preview your look.</p>
        </div>

        <span className="tryon-product-count" aria-live="polite">
          {loading
            ? "Loading..."
            : `${visibleProducts.length} of ${products.length} pieces`}
        </span>
      </div>

      <label className="tryon-garment-search">
        <span className="tryon-search-icon" aria-hidden="true">
          ⌕
        </span>

        <input
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search the collection"
          aria-label="Search garments"
        />

        {searchTerm && (
          <button
            type="button"
            className="tryon-search-clear"
            onClick={() => setSearchTerm("")}
            aria-label="Clear garment search"
          >
            ×
          </button>
        )}
      </label>

      <div
        className="tryon-category-tabs"
        role="group"
        aria-label="Filter garments by category"
      >
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.label}
            type="button"
            aria-pressed={activeCategory === tab.label}
            className={activeCategory === tab.label ? "active" : ""}
            onClick={() => setActiveCategory(tab.label)}
            disabled={isGenerating}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="tryon-library-state" role="status">
          <span className="tryon-library-loader" aria-hidden="true" />
          <p>Loading the collection...</p>
        </div>
      ) : error ? (
        <div
          className="tryon-library-state tryon-library-state--error"
          role="alert"
        >
          <p>{error}</p>
          <button type="button" onClick={onRetry}>
            Try again
          </button>
        </div>
      ) : visibleProducts.length > 0 ? (
        <div className="tryon-garment-grid">
          {visibleProducts.map((product) => {
            const isSelected = selectedProduct?._id === product._id;
            const image = normalizeImageUrl(product.image);

            return (
              <button
                type="button"
                key={product._id}
                className={`tryon-garment-card ${isSelected ? "selected" : ""}`}
                onClick={() => onSelectProduct(product)}
                disabled={isGenerating}
                aria-pressed={isSelected}
              >
                <span className="tryon-garment-image-wrap">
                  <Image
                    src={image}
                    alt={product.name}
                    width={320}
                    height={420}
                    unoptimized
                  />

                  {isSelected && (
                    <span className="tryon-garment-selected">
                      <span aria-hidden="true">✓</span>
                      Selected
                    </span>
                  )}
                </span>

                <span className="tryon-garment-card-meta">
                  <span className="tryon-garment-name">{product.name}</span>

                  <span className="tryon-garment-category">
                    {product.category}
                  </span>

                  <span className="tryon-garment-price">
                    ₹{product.price.toLocaleString("en-IN")}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="tryon-library-state">
          <span className="tryon-empty-icon" aria-hidden="true">
            ◇
          </span>
          <p>No garments match this selection.</p>
          {(searchTerm || activeCategory !== "All") && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setActiveCategory("All");
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {selectedProduct && (
        <div className="tryon-selected-garment">
          <div className="tryon-selected-garment-heading">
            <span className="tryon-panel-kicker">YOUR SELECTION</span>
            <span className="tryon-selection-indicator">
              <span aria-hidden="true">✓</span>
              Selected
            </span>
          </div>

          <div className="tryon-selected-garment-top">
            <div className="tryon-selected-garment-image">
              {selectedImage && (
                <Image
                  src={selectedImage}
                  alt={selectedProduct.name}
                  width={160}
                  height={200}
                  unoptimized
                />
              )}
            </div>

            <div className="tryon-selected-garment-copy">
              <h3>{selectedProduct.name}</h3>
              <p>{selectedProduct.category}</p>
              <strong>₹{selectedProduct.price.toLocaleString("en-IN")}</strong>
            </div>
          </div>

          {colors.length > 0 && (
            <div className="tryon-option-group">
              <div className="tryon-option-heading">
                <span>Color</span>
                <strong>{activeColor || "Choose color"}</strong>
              </div>

              <div
                className="tryon-color-options"
                role="group"
                aria-label="Garment color"
              >
                {colors.map((color) => {
                  const isActive =
                    activeColor.toLowerCase() === color.toLowerCase();

                  return (
                    <button
                      key={color}
                      type="button"
                      className={`tryon-color-option ${
                        isActive ? "active" : ""
                      }`}
                      style={{
                        background: getSwatchBackground(color),
                      }}
                      title={color}
                      aria-label={`Select ${color}`}
                      aria-pressed={isActive}
                      disabled={isGenerating}
                      onClick={() => onSelectColor(color)}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {!!selectedProduct.sizes?.length && (
            <div className="tryon-option-group">
              <div className="tryon-option-heading">
                <span>Size</span>
                <strong>{selectedSize || "Choose size"}</strong>
              </div>

              <div
                className="tryon-size-options"
                role="group"
                aria-label="Garment size"
              >
                {selectedProduct.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    className={selectedSize === size ? "active" : ""}
                    aria-pressed={selectedSize === size}
                    disabled={isGenerating}
                    onClick={() => onSelectSize(size)}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
