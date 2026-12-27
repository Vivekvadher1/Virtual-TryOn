"use client";

import Image from "next/image";
import Link from "next/link";
import { FiRefreshCw } from "react-icons/fi";
import type { Product } from "@/types/product";
import { getSwatchBackground } from "@/utils/colorSwatch";

interface TryOnProductPanelProps {
  productId: string | null;
  product: Product | null;
  loading: boolean;
  error: string;
  activeGarmentImage: string;
  displayColor: string;
  availableColors: string[];
  selectedColor: string | null;
  selectedSize: string | null;
  isGenerating: boolean;
  onSelectColor: (color: string) => void;
  onSelectSize: (size: string) => void;
  onRetryLoad: () => void;
}

export default function TryOnProductPanel({
  productId,
  product,
  loading,
  error,
  activeGarmentImage,
  displayColor,
  availableColors,
  selectedColor,
  selectedSize,
  isGenerating,
  onSelectColor,
  onSelectSize,
  onRetryLoad,
}: TryOnProductPanelProps) {
  return (
    <div className="try-on-product">
      <h2>Selected Product</h2>
      {loading ? (
        <div className="selected-product-placeholder">
          <p>Loading selected product...</p>
        </div>
      ) : product ? (
        <div className="selected-product-card">
          {activeGarmentImage !== "" && (
            <Image
              key={activeGarmentImage}
              src={activeGarmentImage}
              alt={
                displayColor !== "Not selected"
                  ? `${product.name} - ${displayColor}`
                  : product.name
              }
              width={300}
              height={350}
              className="selected-product-image"
            />
          )}
          <div className="selected-product-info">
            <h3>{product.name}</h3>
            <p>{product.category}</p>
            <h4>₹{product.price.toLocaleString("en-IN")}</h4>

            {availableColors.length > 0 && (
              <div className="try-on-inline-switcher">
                <span className="try-on-inline-label">
                  Color: <strong>{displayColor}</strong>
                </span>
                <div
                  className="try-on-color-swatches"
                  role="group"
                  aria-label="Switch product color"
                >
                  {availableColors.map((color) => {
                    const isActive =
                      selectedColor?.trim().toLowerCase() ===
                      color.toLowerCase();
                    return (
                      <button
                        key={color}
                        type="button"
                        className={`try-on-color-swatch ${isActive ? "active" : ""}`}
                        style={{ background: getSwatchBackground(color) }}
                        title={color}
                        aria-label={`Select color ${color}`}
                        aria-pressed={isActive}
                        disabled={isGenerating}
                        onClick={() => onSelectColor(color)}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {product.sizes && product.sizes.length > 0 && (
              <div className="try-on-inline-switcher">
                <span className="try-on-inline-label">
                  Size: <strong>{selectedSize || "Not selected"}</strong>
                </span>
                <div
                  className="try-on-size-pills"
                  role="group"
                  aria-label="Switch product size"
                >
                  {product.sizes.map((size) => {
                    const isActive = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        className={`try-on-size-pill ${isActive ? "active" : ""}`}
                        aria-pressed={isActive}
                        disabled={isGenerating}
                        onClick={() => onSelectSize(size)}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="selected-product-placeholder">
          <p>
            {error || "No product selected. Please choose a product first."}
          </p>
          <div className="photo-action-buttons">
            {productId && (
              <button
                type="button"
                className="upload-photo-btn"
                onClick={onRetryLoad}
              >
                <FiRefreshCw aria-hidden="true" /> Retry Loading
              </button>
            )}
            <Link href="/explore" className="remove-photo-btn">
              Browse Products
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
