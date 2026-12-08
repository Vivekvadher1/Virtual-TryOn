"use client";

import Image from "next/image";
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
      <h2>Order Summary ({items.length})</h2>

      <div className="checkout-items">
        {items.map((item) => (
          <div key={item.variantKey} className="checkout-mini-item">
            {item.imageUrl ? (
              <Image
                src={item.imageUrl}
                alt={item.productName}
                width={56}
                height={70}
                className="checkout-mini-img"
              />
            ) : (
              <div className="checkout-mini-placeholder">No Img</div>
            )}

            <div className="checkout-mini-info">
              <p className="checkout-mini-name">{item.productName}</p>
              <span className="checkout-mini-meta">
                {[item.color, item.size].filter(Boolean).join(" · ")} · Qty:{" "}
                {item.quantity}
              </span>
            </div>

            <strong className="checkout-mini-price">
              {formatInr(item.price * item.quantity)}
            </strong>
          </div>
        ))}
      </div>

      <div className="checkout-summary-divider" />

      <div className="checkout-summary-row">
        <span>Subtotal</span>
        <span>{formatInr(subtotal)}</span>
      </div>

      <div className="checkout-summary-row">
        <span>Delivery</span>
        <span>{deliveryFee === 0 ? "Free" : formatInr(deliveryFee)}</span>
      </div>

      <div className="checkout-summary-divider" />

      <div className="checkout-summary-row checkout-summary-total">
        <span>Total</span>
        <span>{formatInr(totalPayable)}</span>
      </div>
    </aside>
  );
}
