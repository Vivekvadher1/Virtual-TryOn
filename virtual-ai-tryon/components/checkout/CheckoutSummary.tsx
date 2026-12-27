"use client";

import Image from "next/image";
import { FiPackage, FiShield, FiTruck } from "react-icons/fi";
import { formatInr } from "@/utils/pricing";

export interface CheckoutCartItem {
  variantKey: string;
  productName: string;
  imageUrl?: string;
  color?: string;
  size?: string;
  price: number;
  quantity: number;
}

interface CheckoutSummaryProps {
  items: CheckoutCartItem[];
  subtotal: number;
  deliveryFee: number;
  totalPayable: number;
}

export default function CheckoutSummary({
  items,
  subtotal,
  deliveryFee,
  totalPayable,
}: CheckoutSummaryProps) {
  return (
    <aside className="checkout-summary-card">
      <div className="checkout-summary-heading">
        <div>
          <span className="checkout-overline">YOUR SELECTION</span>
          <h2>Order summary</h2>
        </div>
        <span className="checkout-summary-count">
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
      </div>

      <div className="checkout-items">
        {items.map((item) => (
          <article key={item.variantKey} className="checkout-mini-item">
            <div className="checkout-mini-image-wrap">
              {item.imageUrl ? (
                <Image
                  src={item.imageUrl}
                  alt={item.productName}
                  width={72}
                  height={92}
                  className="checkout-mini-img"
                />
              ) : (
                <div className="checkout-mini-placeholder">
                  <FiPackage aria-hidden="true" />
                </div>
              )}
              <span className="checkout-mini-quantity">{item.quantity}</span>
            </div>

            <div className="checkout-mini-info">
              <p className="checkout-mini-name">{item.productName}</p>
              {(item.color || item.size) && (
                <span className="checkout-mini-meta">
                  {[item.color, item.size].filter(Boolean).join(" · ")}
                </span>
              )}
              <span className="checkout-mini-meta">
                Quantity: {item.quantity}
              </span>
            </div>

            <strong className="checkout-mini-price">
              {formatInr(item.price * item.quantity)}
            </strong>
          </article>
        ))}
      </div>

      <div className="checkout-summary-divider" />

      <div className="checkout-summary-calculations">
        <div className="checkout-summary-row">
          <span>Subtotal</span>
          <strong>{formatInr(subtotal)}</strong>
        </div>

        <div className="checkout-summary-row">
          <span className="checkout-delivery-label">
            <FiTruck aria-hidden="true" />
            Delivery
          </span>
          <strong>{deliveryFee === 0 ? "Free" : formatInr(deliveryFee)}</strong>
        </div>
      </div>

      <div className="checkout-summary-divider" />

      <div className="checkout-summary-row checkout-summary-total">
        <span>Total payable</span>
        <strong>{formatInr(totalPayable)}</strong>
      </div>

      <div className="checkout-summary-footnote">
        <FiShield aria-hidden="true" />
        <p>
          Your order is prepared with care. Delivery and order details will be
          available in your account.
        </p>
      </div>
    </aside>
  );
}
