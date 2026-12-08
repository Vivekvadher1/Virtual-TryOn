"use client";

import Link from "next/link";
import { getSwatchBackground } from "@/utils/colorSwatch";

interface ProductVariantSelectorProps {
  productId: string;
  sizes?: string[];
  colorOptions: string[];
  selectedSize: string | null;
  selectedColor: string | null;
  addedToCart: boolean;
  isWishlisted: boolean;
  onSelectSize: (size: string) => void;
  onSelectColor: (color: string) => void;
  onAddToCart: () => void;
  onToggleWishlist: () => void;
}

export default function ProductVariantSelector({
  productId,
  sizes,
  colorOptions,
  selectedSize,
  selectedColor,
  addedToCart,
  isWishlisted,
  onSelectSize,
  onSelectColor,
  onAddToCart,
  onToggleWishlist,
}: ProductVariantSelectorProps) {
  const tryOnHref = `/explore/try-on?productId=${productId}&size=${encodeURIComponent(
    selectedSize ?? "",
  )}&color=${encodeURIComponent(selectedColor ?? "")}`;

  return (
    <>
      {sizes && sizes.length > 0 && (
        <div className="product-size-section">
          <h3>Select Size</h3>
          <div className="product-size-options">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                className={`product-size-btn ${
                  selectedSize === size ? "selected" : ""
                }`}
                onClick={() => onSelectSize(size)}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      )}

      {colorOptions.length > 0 && (
        <div className="product-color-section">
          <h3>
            Select Color
            {selectedColor && `: ${selectedColor}`}
          </h3>
          <div className="product-color-options">
            {colorOptions.map((color) => (
              <button
                key={color}
                type="button"
                className={`product-color-btn ${
                  selectedColor === color ? "selected" : ""
                }`}
                style={{ background: getSwatchBackground(color) }}
                aria-label={`Select ${color}`}
                aria-pressed={selectedColor === color}
                onClick={() => onSelectColor(color)}
              />
            ))}
          </div>
        </div>
      )}

      <div className="product-details-actions">
        <button
          type="button"
          className={`product-cart-btn ${addedToCart ? "added" : ""}`}
          onClick={onAddToCart}
        >
          {addedToCart ? "✓ Added to Cart" : "Add to Cart"}
        </button>

        <button
          type="button"
          className={`product-wishlist-btn ${isWishlisted ? "active" : ""}`}
          onClick={onToggleWishlist}
          aria-pressed={isWishlisted}
        >
          {isWishlisted ? "♥ Added to Wishlist" : "♡ Add to Wishlist"}
        </button>

        <Link href={tryOnHref} className="product-try-on-btn">
          Try On
        </Link>
      </div>
    </>
  );
}