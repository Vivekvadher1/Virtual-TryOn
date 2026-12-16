// "use client";

// import Link from "next/link";
// import { getSwatchBackground } from "@/utils/colorSwatch";

// interface ProductVariantSelectorProps {
//   productId: string;
//   sizes?: string[];
//   colorOptions: string[];
//   selectedSize: string | null;
//   selectedColor: string | null;
//   addedToCart: boolean;
//   isWishlisted: boolean;
//   onSelectSize: (size: string) => void;
//   onSelectColor: (color: string) => void;
//   onAddToCart: () => void;
//   onToggleWishlist: () => void;
// }

// export default function ProductVariantSelector({
//   productId,
//   sizes,
//   colorOptions,
//   selectedSize,
//   selectedColor,
//   addedToCart,
//   isWishlisted,
//   onSelectSize,
//   onSelectColor,
//   onAddToCart,
//   onToggleWishlist,
// }: ProductVariantSelectorProps) {
//   const tryOnHref = `/explore/try-on?productId=${productId}&size=${encodeURIComponent(
//     selectedSize ?? "",
//   )}&color=${encodeURIComponent(selectedColor ?? "")}`;

//   return (
//     <>
//       {sizes && sizes.length > 0 && (
//         <div className="product-size-section">
//           <h3>Select Size</h3>
//           <div className="product-size-options">
//             {sizes.map((size) => (
//               <button
//                 key={size}
//                 type="button"
//                 className={`product-size-btn ${
//                   selectedSize === size ? "selected" : ""
//                 }`}
//                 onClick={() => onSelectSize(size)}
//               >
//                 {size}
//               </button>
//             ))}
//           </div>
//         </div>
//       )}

//       {colorOptions.length > 0 && (
//         <div className="product-color-section">
//           <h3>
//             Select Color
//             {selectedColor && `: ${selectedColor}`}
//           </h3>
//           <div className="product-color-options">
//             {colorOptions.map((color) => (
//               <button
//                 key={color}
//                 type="button"
//                 className={`product-color-btn ${
//                   selectedColor === color ? "selected" : ""
//                 }`}
//                 style={{ background: getSwatchBackground(color) }}
//                 aria-label={`Select ${color}`}
//                 aria-pressed={selectedColor === color}
//                 onClick={() => onSelectColor(color)}
//               />
//             ))}
//           </div>
//         </div>
//       )}

//       <div className="product-details-actions">
//         <button
//           type="button"
//           className={`product-cart-btn ${addedToCart ? "added" : ""}`}
//           onClick={onAddToCart}
//         >
//           {addedToCart ? "✓ Added to Cart" : "Add to Cart"}
//         </button>

//         <button
//           type="button"
//           className={`product-wishlist-btn ${isWishlisted ? "active" : ""}`}
//           onClick={onToggleWishlist}
//           aria-pressed={isWishlisted}
//         >
//           {isWishlisted ? "♥ Added to Wishlist" : "♡ Add to Wishlist"}
//         </button>

//         <Link href={tryOnHref} className="product-try-on-btn">
//           Try On
//         </Link>
//       </div>
//     </>
//   );
// }

"use client";

import Link from "next/link";
import { getSwatchBackground } from "@/utils/colorSwatch";

export interface VariantStockItem {
  color: string;
  size: string;
  stock: number;
}

interface ProductVariantSelectorProps {
  productId: string;
  sizes?: string[];
  colorOptions: string[];
  variantStock?: VariantStockItem[];
  selectedSize: string | null;
  selectedColor: string | null;
  addedToCart: boolean;
  isWishlisted: boolean;
  onSelectSize: (size: string) => void;
  onSelectColor: (color: string) => void;
  onAddToCart: () => void;
  onToggleWishlist: () => void;
}

function getStockForPair(
  variantStock: VariantStockItem[] | undefined,
  color: string | null,
  size: string | null,
): number | null {
  if (!Array.isArray(variantStock) || variantStock.length === 0) return null;

  const targetColor = (color ?? "").trim().toLowerCase();
  const targetSize = (size ?? "").trim().toLowerCase();

  return variantStock
    .filter((entry) => {
      const colorOk =
        !targetColor || entry.color.trim().toLowerCase() === targetColor;
      const sizeOk =
        !targetSize || entry.size.trim().toLowerCase() === targetSize;
      return colorOk && sizeOk;
    })
    .reduce((sum, entry) => sum + Math.max(0, Number(entry.stock) || 0), 0);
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

  const hasStockTracking =
    Array.isArray(variantStock) && variantStock.length > 0;
  const activeStock = hasStockTracking
    ? getStockForPair(variantStock, selectedColor, selectedSize)
    : null;
  const isSelectedOutOfStock =
    hasStockTracking && activeStock !== null && activeStock <= 0;

  return (
    <>
      {sizes && sizes.length > 0 && (
        <div className="product-size-section">
          <h3>Select Size</h3>
          <div className="product-size-options">
            {sizes.map((size) => {
              const sizeStock = hasStockTracking
                ? getStockForPair(variantStock, selectedColor, size)
                : null;
              const sizeOutOfStock =
                hasStockTracking && sizeStock !== null && sizeStock <= 0;

              return (
                <button
                  key={size}
                  type="button"
                  disabled={sizeOutOfStock}
                  className={`product-size-btn ${
                    selectedSize === size ? "selected" : ""
                  } ${sizeOutOfStock ? "out-of-stock" : ""}`}
                  onClick={() => onSelectSize(size)}
                  title={
                    hasStockTracking && sizeStock !== null
                      ? sizeStock > 0
                        ? `${size} (${sizeStock} available)`
                        : `${size} (Out of stock)`
                      : size
                  }
                >
                  <span>{size}</span>
                  {sizeOutOfStock && (
                    <span className="variant-stock-tag">Out</span>
                  )}
                </button>
              );
            })}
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
            {colorOptions.map((color) => {
              const colorStock = hasStockTracking
                ? getStockForPair(variantStock, color, null)
                : null;
              const colorOutOfStock =
                hasStockTracking && colorStock !== null && colorStock <= 0;

              return (
                <button
                  key={color}
                  type="button"
                  className={`product-color-btn ${
                    selectedColor === color ? "selected" : ""
                  } ${colorOutOfStock ? "out-of-stock" : ""}`}
                  style={{ background: getSwatchBackground(color) }}
                  aria-label={
                    colorOutOfStock ? `${color} (Out of stock)` : `Select ${color}`
                  }
                  aria-pressed={selectedColor === color}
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

      {hasStockTracking && activeStock !== null && (
        <p className="product-variant-stock-note">
          {activeStock <= 0
            ? "Out of stock for this selection"
            : `${activeStock} available in stock`}
        </p>
      )}

      <div className="product-details-actions">
        <button
          type="button"
          disabled={isSelectedOutOfStock}
          className={`product-cart-btn ${addedToCart ? "added" : ""} ${
            isSelectedOutOfStock ? "disabled" : ""
          }`}
          onClick={onAddToCart}
        >
          {isSelectedOutOfStock
            ? "Out of Stock"
            : addedToCart
              ? "✓ Added to Cart"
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
        </Link>
      </div>
    </>
  );
}
