"use client";

import Link from "next/link";
import { getSwatchBackground } from "@/utils/colorSwatch";
import {
  getVariantStockCount,
  hasTrackedVariantStock,
  type VariantStockEntry,
} from "@/utils/variantStock";

interface ProductVariantSelectorProps {
  productId: string;
  sizes?: string[];
  colorOptions: string[];
  variantStock?: VariantStockEntry[];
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
  variantStock,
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

  const stockProduct = variantStock?.length ? { variantStock } : null;

  const hasStockTracking = hasTrackedVariantStock(stockProduct);

  const activeStock = hasStockTracking
    ? getVariantStockCount(stockProduct, selectedColor, selectedSize)
    : null;

  const isSelectedOutOfStock =
    hasStockTracking && activeStock !== null && activeStock <= 0;

  return (
    <div className="variant-selector">
      {sizes && sizes.length > 0 && (
        <div className="product-size-section">
          <div className="variant-section-heading">
            <h3>Select Size</h3>

            {selectedSize && (
              <span className="variant-selected-value">{selectedSize}</span>
            )}
          </div>

          <div className="product-size-options">
            {sizes.map((size) => {
              const sizeStock = hasStockTracking
                ? getVariantStockCount(stockProduct, selectedColor, size)
                : null;

              const sizeOutOfStock =
                hasStockTracking && sizeStock !== null && sizeStock <= 0;

              const isSelected = selectedSize === size;

              return (
                <button
                  key={size}
                  type="button"
                  disabled={sizeOutOfStock}
                  className={`product-size-btn ${
                    isSelected ? "selected" : ""
                  } ${sizeOutOfStock ? "out-of-stock" : ""}`}
                  onClick={() => onSelectSize(size)}
                  aria-pressed={isSelected}
                  title={
                    hasStockTracking && sizeStock !== null
                      ? sizeStock > 0
                        ? `${size} (${sizeStock} available)`
                        : `${size} (Out of stock)`
                      : size
                  }
                >
                  <span>{size}</span>

                </button>
              );
            })}
          </div>
        </div>
      )}

      {colorOptions.length > 0 && (
        <div className="product-color-section">
          <div className="variant-section-heading">
            <h3>Choose a colour</h3>

            {selectedColor && (
              <span className="variant-selected-value">{selectedColor}</span>
            )}
          </div>

          <div className="product-color-options">
            {colorOptions.map((color) => {
              const colorStock = hasStockTracking
                ? getVariantStockCount(stockProduct, color, null)
                : null;

              const colorOutOfStock =
                hasStockTracking && colorStock !== null && colorStock <= 0;

              const isSelected = selectedColor === color;

              return (
                <button
                  key={color}
                  type="button"
                  className={`product-color-btn ${
                    isSelected ? "selected" : ""
                  } ${colorOutOfStock ? "out-of-stock" : ""}`}
                  style={{
                    background: getSwatchBackground(color),
                  }}
                  aria-label={
                    colorOutOfStock
                      ? `${color} (Out of stock)`
                      : `Select ${color}`
                  }
                  aria-pressed={isSelected}
                  title={
                    hasStockTracking && colorStock !== null
                      ? colorStock > 0
                        ? `${color} (${colorStock} total in stock)`
                        : `${color} (Out of stock)`
                      : color
                  }
                  onClick={() => onSelectColor(color)}
                />
              );
            })}
          </div>
        </div>
      )}

      <div className="product-details-actions">
        <button
          type="button"
          disabled={isSelectedOutOfStock}
          className={`product-cart-btn ${
            addedToCart ? "added" : ""
          } ${isSelectedOutOfStock ? "disabled" : ""}`}
          onClick={onAddToCart}
        >
          {isSelectedOutOfStock
            ? "Unavailable"
            : addedToCart
              ? "Added to Cart"
              : "Add to Cart"}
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
          <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </div>
  );
}
