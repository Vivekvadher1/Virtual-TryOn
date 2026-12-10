"use client";

import BackButton from "@/components/ui/BackButton";
import { useCart } from "@/context/CartContext";
import { calculateOrderTotals, formatInr } from "@/utils/pricing";
import Image from "next/image";
import Link from "next/link";

function getProductVariantHref(productId: string, color?: string): string {
  if (!color) return `/explore/${productId}`;
  return `/explore/${productId}?color=${encodeURIComponent(color)}`;
}

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeFromCart } = useCart();
  const { deliveryFee, totalPayable } = calculateOrderTotals(
    subtotal,
    items.length,
  );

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

      <section className="cart-layout">
        <div className="cart-items-list">
          {items.map((item) => {
            const productHref = getProductVariantHref(
              item.productId,
              item.color,
            );
            const lineTotal = item.price * item.quantity;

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
                  </div>

                  <p className="cart-item-unit-price">
                    {formatInr(item.price)} each
                  </p>

                  <div className="cart-item-bottom">
                    <div className="cart-qty-controls">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.variantKey, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.variantKey, item.quantity + 1)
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

          <Link href="/checkout" className="cart-checkout-btn">
            Proceed to Checkout
          </Link>
        </aside>
      </section>
    </main>
  );
}