"use client";

import { useEffect, useMemo, useState } from "react";
import BackButton from "@/components/ui/BackButton";
import { useCart } from "@/context/CartContext";
import type { Product } from "@/types/product";
import {
  getVariantStockCount,
  hasTrackedVariantStock,
} from "@/utils/variantStock";
import { calculateOrderTotals, formatInr } from "@/utils/pricing";
import Image from "next/image";
import Link from "next/link";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

function getProductVariantHref(productId: string, color?: string): string {
  if (!color) return `/explore/${productId}`;
  return `/explore/${productId}?color=${encodeURIComponent(color)}`;
}

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeFromCart } = useCart();
  const [productsById, setProductsById] = useState<Record<string, Product>>(
    {},
  );
  const [stockNotice, setStockNotice] = useState("");

  const { deliveryFee, totalPayable } = calculateOrderTotals(
    subtotal,
    items.length,
  );

  const uniqueProductIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of items) {
      if (item.productId) ids.add(item.productId);
    }
    return Array.from(ids);
  }, [items]);

  useEffect(() => {
    if (uniqueProductIds.length === 0) return;

    let active = true;

    async function loadVariantStock() {
      const entries = await Promise.all(
        uniqueProductIds.map(async (productId) => {
          try {
            const res = await fetch(`${API_BASE}/api/products/${productId}`, {
              cache: "no-store",
            });
            if (!res.ok) return null;
            const json = await res.json();
            if (!json?.success || !json?.data) return null;
            return [productId, json.data as Product] as const;
          } catch {
            return null;
          }
        }),
      );

      if (!active) return;

      setProductsById((prev) => {
        const next = { ...prev };
        for (const pair of entries) {
          if (pair) {
            next[pair[0]] = pair[1];
          }
        }
        return next;
      });
    }

    loadVariantStock();

    return () => {
      active = false;
    };
  }, [uniqueProductIds]);

  const hasOverStockItem = useMemo(() => {
    return items.some((item) => {
      const product = productsById[item.productId];
      if (!product || !hasTrackedVariantStock(product)) return false;
      const maxStock = getVariantStockCount(product, item.color, item.size);
      return maxStock !== null && item.quantity > maxStock;
    });
  }, [items, productsById]);

  function handleQuantityStep(
    variantKey: string,
    productId: string,
    color: string | undefined,
    size: string | undefined,
    nextQty: number,
  ) {
    setStockNotice("");

    if (nextQty <= 0) {
      updateQuantity(variantKey, 0);
      return;
    }

    const product = productsById[productId];
    if (product && hasTrackedVariantStock(product)) {
      const maxStock = getVariantStockCount(product, color, size);
      if (maxStock !== null && nextQty > maxStock) {
        setStockNotice(
          maxStock <= 0
            ? "This color and size is now out of stock."
            : `Only ${maxStock} left in stock for ${[color, size].filter(Boolean).join(" / ")}.`,
        );
        return;
      }
    }

    updateQuantity(variantKey, nextQty);
  }

  if (items.length === 0) {
    return (
      <main className="cart-page">
        <section className="cart-empty-state">
          <h1>Your Cart is Empty</h1>
          <p>
            Explore products or try on outfits virtually, then add your favorite
            variants to your bag.
          </p>
          <div className="cart-empty-actions">
            <Link href="/explore" className="cart-primary-btn">
              Explore Products
            </Link>
            <Link href="/explore/try-on" className="cart-secondary-btn">
              Open Virtual Try-On
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="cart-page">
      <div className="cart-header">
        <BackButton href="/explore" label="Continue Shopping" />
        <h1>Your Shopping Bag</h1>
      </div>

      {stockNotice && (
        <div role="alert" className="cart-stock-alert">
          {stockNotice}
        </div>
      )}

      <section className="cart-layout">
        <div className="cart-items-list">
          {items.map((item) => {
            const productHref = getProductVariantHref(
              item.productId,
              item.color,
            );
            const lineTotal = item.price * item.quantity;
            const product = productsById[item.productId];
            const tracked = product ? hasTrackedVariantStock(product) : false;
            const maxStock = tracked
              ? getVariantStockCount(product, item.color, item.size)
              : null;
            const reachedMax =
              tracked && maxStock !== null && item.quantity >= maxStock;

            return (
              <article key={item.variantKey} className="cart-item-card">
                <Link href={productHref} className="cart-item-image-wrap">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      width={120}
                      height={150}
                      className="cart-item-image"
                    />
                  ) : (
                    <div className="cart-item-placeholder">No Image</div>
                  )}
                </Link>

                <div className="cart-item-details">
                  <div className="cart-item-top">
                    <Link href={productHref} className="cart-item-title">
                      {item.productName}
                    </Link>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.variantKey)}
                      className="cart-remove-btn"
                      aria-label={`Remove ${item.productName}`}
                    >
                      Remove
                    </button>
                  </div>

                  <div className="cart-item-variants">
                    {item.color && <span>Color: {item.color}</span>}
                    {item.size && <span>Size: {item.size}</span>}
                    {tracked && maxStock !== null && (
                      <span>
                        {maxStock > 0 ? `${maxStock} available` : "Out of stock"}
                      </span>
                    )}
                  </div>

                  <p className="cart-item-unit-price">
                    {formatInr(item.price)} each
                  </p>

                  <div className="cart-item-bottom">
                    <div className="cart-qty-controls">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuantityStep(
                            item.variantKey,
                            item.productId,
                            item.color,
                            item.size,
                            item.quantity - 1,
                          )
                        }
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        disabled={reachedMax}
                        onClick={() =>
                          handleQuantityStep(
                            item.variantKey,
                            item.productId,
                            item.color,
                            item.size,
                            item.quantity + 1,
                          )
                        }
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    <strong className="cart-item-line-total">
                      {formatInr(lineTotal)}
                    </strong>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <aside className="cart-summary-card">
          <h2>Order Summary</h2>

          <div className="cart-summary-row">
            <span>Subtotal</span>
            <span>{formatInr(subtotal)}</span>
          </div>

          <div className="cart-summary-row">
            <span>Delivery</span>
            <span>{deliveryFee === 0 ? "Free" : formatInr(deliveryFee)}</span>
          </div>

          <div className="cart-summary-divider" />

          <div className="cart-summary-row cart-summary-total">
            <span>Total</span>
            <span>{formatInr(totalPayable)}</span>
          </div>

          {hasOverStockItem ? (
            <p role="alert" className="cart-stock-alert">
              One or more items exceed available stock. Reduce quantity before
              checking out.
            </p>
          ) : (
            <Link href="/checkout" className="cart-checkout-btn">
              Proceed to Checkout
            </Link>
          )}
        </aside>
      </section>
    </main>
  );
}