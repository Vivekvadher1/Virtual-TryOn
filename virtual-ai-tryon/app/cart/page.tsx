"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FiArrowRight,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiTrash2,
  FiTruck,
} from "react-icons/fi";

import BackButton from "@/components/ui/BackButton";
import { useCart } from "@/context/CartContext";
import type { Product } from "@/types/product";
import {
  getVariantStockCount,
  hasTrackedVariantStock,
} from "@/utils/variantStock";
import { calculateOrderTotals, formatInr } from "@/utils/pricing";
import { gsap, useGSAP } from "@/lib/gsap";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

const FREE_DELIVERY_THRESHOLD = 1999;

function getProductVariantHref(productId: string, color?: string): string {
  if (!color) return `/explore/${productId}`;
  return `/explore/${productId}?color=${encodeURIComponent(color)}`;
}

function HangerIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="cart-hanger-icon"
    >
      <path d="M12 7a2.25 2.25 0 1 0-2.25-2.25" />
      <path d="M12 7v2.2" />
      <path d="M12 9.2 3.4 15.1a1.5 1.5 0 0 0 .85 2.73h15.5a1.5 1.5 0 0 0 .85-2.73L12 9.2Z" />
    </svg>
  );
}

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeFromCart } = useCart();

  const pageRef = useRef<HTMLElement>(null);

  const [productsById, setProductsById] = useState<Record<string, Product>>({});
  const [stockNotice, setStockNotice] = useState("");

  const { deliveryFee, totalPayable } = calculateOrderTotals(
    subtotal,
    items.length,
  );

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  const remainingForFreeDelivery = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD - subtotal,
  );

  const deliveryProgress = Math.min(
    100,
    (subtotal / FREE_DELIVERY_THRESHOLD) * 100,
  );

  const uniqueProductIds = useMemo(() => {
    const ids = new Set<string>();

    for (const item of items) {
      if (item.productId) ids.add(item.productId);
    }

    return Array.from(ids);
  }, [items]);

  useEffect(() => {
    if (uniqueProductIds.length === 0) {
      return;
    }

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

      setProductsById(() => {
        const next: Record<string, Product> = {};

        for (const pair of entries) {
          if (pair) {
            next[pair[0]] = pair[1];
          }
        }

        return next;
      });
    }

    void loadVariantStock();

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

  async function handleQuantityStep(variantKey: string, nextQuantity: number) {
    setStockNotice("");

    const result = await updateQuantity(variantKey, nextQuantity);

    if (!result.ok) {
      setStockNotice(
        result.message || "Unable to update this item's quantity.",
      );
    }
  }

  function handleRemove(variantKey: string) {
    setStockNotice("");
    void removeFromCart(variantKey);
  }

  useGSAP(
    () => {
      const page = pageRef.current;
      if (!page) return;

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (reduceMotion) return;

      if (items.length === 0) {
        if (page.querySelector(".cart-empty-shell")) {
          const outer = page.querySelector(".cart-empty-orbit--outer");
          const mid = page.querySelector(".cart-empty-orbit--mid");
          const inner = page.querySelector(".cart-empty-orbit--inner");

          if (outer) {
            gsap.to(outer, {
              rotation: 360,
              duration: 20,
              repeat: -1,
              ease: "none",
              transformOrigin: "50% 50%",
            });
          }

          if (mid) {
            gsap.to(mid, {
              rotation: -360,
              duration: 15,
              repeat: -1,
              ease: "none",
              transformOrigin: "50% 50%",
            });
          }

          if (inner) {
            gsap.to(inner, {
              rotation: 360,
              duration: 11,
              repeat: -1,
              ease: "none",
              transformOrigin: "50% 50%",
            });
          }
        }
        return;
      }

      const intro = page.querySelector(".cart-intro");
      if (intro) {
        gsap.fromTo(
          intro,
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: "power3.out",
          },
        );
      }

      const itemCards = page.querySelectorAll(".cart-item-card");
      if (itemCards.length > 0) {
        gsap.fromTo(
          itemCards,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.09,
            delay: 0.12,
            ease: "power3.out",
          },
        );
      }

      const summaryCard = page.querySelector(".cart-summary-card");
      if (summaryCard) {
        gsap.fromTo(
          summaryCard,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            delay: 0.22,
            ease: "power3.out",
          },
        );
      }
    },
    {
      scope: pageRef,
      dependencies: [items.length],
      revertOnUpdate: true,
    },
  );

  if (items.length === 0) {
    return (
      <main className="cart-page cart-page--empty" ref={pageRef}>
        <div className="cart-empty-shell">
          <div className="cart-empty-art" aria-hidden="true">
            <div className="cart-empty-art__ring cart-empty-ring--outer" />
            <div className="cart-empty-art__ring cart-empty-ring--mid" />
            <div className="cart-empty-art__ring cart-empty-ring--inner" />

            <div className="cart-empty-orbit cart-empty-orbit--outer">
              <span className="cart-empty-art__spark cart-empty-art__spark--one" />
            </div>

            <div className="cart-empty-orbit cart-empty-orbit--mid">
              <span className="cart-empty-art__spark cart-empty-art__spark--three" />
            </div>

            <div className="cart-empty-orbit cart-empty-orbit--inner">
              <span className="cart-empty-art__spark cart-empty-art__spark--two" />
            </div>

            <div className="cart-empty-art__icon">
              <FiShoppingBag />
            </div>
          </div>

          <p className="cart-eyebrow">YOUR WARDROBE STARTS HERE</p>
          <h1>Your bag is waiting.</h1>
          <p className="cart-empty-copy">
            Discover pieces you love, explore new looks, and add your favorite
            outfits to your shopping bag.
          </p>

          <div className="cart-empty-actions">
            <Link href="/explore" className="cart-primary-btn">
              Explore Collection
              <span className="cart-button-icon">
                <FiArrowRight />
              </span>
            </Link>

            <Link href="/explore/try-on" className="cart-secondary-btn">
              <span>Try an Outfit</span>
              <HangerIcon />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="cart-page" ref={pageRef}>
      <div className="cart-intro">
        <div className="cart-intro-top">
          <BackButton href="/explore" label="Continue Shopping" />
          <span className="cart-item-count">
            {totalQuantity} {totalQuantity === 1 ? "ITEM" : "ITEMS"}
          </span>
        </div>

        <div className="cart-heading-row">
          <div>
            <p className="cart-eyebrow">YOUR SELECTED PIECES</p>
            <h1>
              Shopping <em>Bag</em>
            </h1>
            <p className="cart-subtitle">
              Review your selections before making them yours.
            </p>
          </div>

          <div className="cart-heading-mark" aria-hidden="true">
            <FiShoppingBag />
          </div>
        </div>
      </div>

      {stockNotice && (
        <div role="alert" className="cart-stock-alert">
          <span className="cart-stock-alert__mark">!</span>
          {stockNotice}
        </div>
      )}

      <section className="cart-layout">
        <div className="cart-main-column">
          <div className="cart-list-heading">
            <h2>Your Items</h2>
            <span>
              {items.length} {items.length === 1 ? "selection" : "selections"}
            </span>
          </div>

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

              const isOutOfStock =
                tracked && maxStock !== null && maxStock <= 0;

              return (
                <article key={item.variantKey} className="cart-item-card">
                  <Link
                    href={productHref}
                    className="cart-item-image-wrap"
                    aria-label={`View ${item.productName}`}
                  >
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.productName}
                        width={180}
                        height={220}
                        className="cart-item-image"
                        sizes="(max-width: 540px) 104px, 150px"
                      />
                    ) : (
                      <div className="cart-item-placeholder">
                        <FiShoppingBag />
                        <span>No image</span>
                      </div>
                    )}
                  </Link>

                  <div className="cart-item-details">
                    <div className="cart-item-top">
                      <div className="cart-item-title-group">
                        <span className="cart-item-category">
                          SELECTED STYLE
                        </span>
                        <Link href={productHref} className="cart-item-title">
                          {item.productName}
                        </Link>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemove(item.variantKey)}
                        className="cart-remove-btn"
                        aria-label={`Remove ${item.productName} from cart`}
                      >
                        <FiTrash2 />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="cart-item-variants">
                      {item.color && (
                        <span className="cart-variant-chip">
                          <span className="cart-variant-label">Color</span>
                          {item.color}
                        </span>
                      )}

                      {item.size && (
                        <span className="cart-variant-chip">
                          <span className="cart-variant-label">Size</span>
                          {item.size}
                        </span>
                      )}

                      {tracked && maxStock !== null && (
                        <span
                          className={`cart-stock-chip ${
                            isOutOfStock ? "is-out" : ""
                          }`}
                        >
                          {isOutOfStock
                            ? "Out of stock"
                            : `${maxStock} available`}
                        </span>
                      )}
                    </div>

                    <div className="cart-item-bottom">
                      <div className="cart-quantity-block">
                        <span className="cart-quantity-label">QUANTITY</span>

                        <div
                          className="cart-qty-controls"
                          aria-label={`Quantity for ${item.productName}`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              void handleQuantityStep(
                                item.variantKey,
                                item.quantity - 1,
                              )
                            }
                            aria-label="Decrease quantity"
                          >
                            <FiMinus />
                          </button>

                          <span aria-live="polite">{item.quantity}</span>

                          <button
                            type="button"
                            disabled={reachedMax || isOutOfStock}
                            onClick={() =>
                              void handleQuantityStep(
                                item.variantKey,
                                item.quantity + 1,
                              )
                            }
                            aria-label="Increase quantity"
                          >
                            <FiPlus />
                          </button>
                        </div>
                      </div>

                      <div className="cart-item-price">
                        <span>{formatInr(item.price)} each</span>
                        <strong>{formatInr(lineTotal)}</strong>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="cart-continue-row">
            <Link href="/explore" className="cart-continue-link">
              <span aria-hidden="true">←</span>
              Continue exploring
            </Link>
            <span>Thoughtfully selected. Ready when you are.</span>
          </div>
        </div>

        <aside className="cart-summary-card">
          <div className="cart-summary-heading">
            <div>
              <p className="cart-eyebrow">THE TOTAL</p>
              <h2>Order Summary</h2>
            </div>
            <span className="cart-summary-icon" aria-hidden="true">
              <FiShoppingBag />
            </span>
          </div>

          <div className="cart-delivery-note">
            <div className="cart-delivery-note__icon">
              <FiTruck />
            </div>

            <div className="cart-delivery-note__content">
              {remainingForFreeDelivery > 0 ? (
                <>
                  <p>
                    Add <strong>{formatInr(remainingForFreeDelivery)}</strong>{" "}
                    more for free delivery.
                  </p>
                  <div
                    className="cart-delivery-progress"
                    role="progressbar"
                    aria-label="Free delivery progress"
                    aria-valuemin={0}
                    aria-valuemax={FREE_DELIVERY_THRESHOLD}
                    aria-valuenow={Math.min(subtotal, FREE_DELIVERY_THRESHOLD)}
                  >
                    <span style={{ width: `${deliveryProgress}%` }} />
                  </div>
                </>
              ) : (
                <p>
                  <strong>You unlocked free delivery.</strong> Enjoy it!
                </p>
              )}
            </div>
          </div>

          <div className="cart-summary-items">
            <div className="cart-summary-row">
              <span>Items ({totalQuantity})</span>
              <span>{formatInr(subtotal)}</span>
            </div>

            <div className="cart-summary-row">
              <span>Delivery</span>
              <span className={deliveryFee === 0 ? "is-free" : ""}>
                {deliveryFee === 0 ? "Complimentary" : formatInr(deliveryFee)}
              </span>
            </div>
          </div>

          <div className="cart-summary-divider" />

          <div className="cart-summary-total">
            <div>
              <span>Total payable</span>
              <small>Inclusive of delivery charges</small>
            </div>
            <strong>{formatInr(totalPayable)}</strong>
          </div>

          {hasOverStockItem ? (
            <p role="alert" className="cart-checkout-warning">
              One or more quantities exceed available stock. Please adjust them
              before checkout.
            </p>
          ) : (
            <Link href="/checkout" className="cart-checkout-btn">
              <span>Proceed to Checkout</span>
              <span className="cart-button-icon">
                <FiArrowRight />
              </span>
            </Link>
          )}

          <div className="cart-summary-footer">
            <span className="cart-secure-mark" aria-hidden="true">
              ✓
            </span>
            <p>Secure checkout · Your selections are saved</p>
          </div>

          <div className="cart-payment-note">
            <span>PAYMENT OPTIONS</span>
            <strong>COD</strong>
            <strong>UPI</strong>
            <strong>CARDS</strong>
          </div>
        </aside>
      </section>
    </main>
  );
}
