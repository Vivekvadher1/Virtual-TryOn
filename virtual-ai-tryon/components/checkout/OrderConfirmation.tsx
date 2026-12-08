"use client";

import Link from "next/link";
import { formatInr } from "@/utils/pricing";

export interface ShippingAddressData {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface PlacedOrderData {
  orderNumber: string;
  totalAmount: number;
  paymentMethod: string;
  status: string;
  shippingAddress: ShippingAddressData;
}

interface OrderConfirmationProps {
  order: PlacedOrderData;
}

export default function OrderConfirmation({ order }: OrderConfirmationProps) {
  const { shippingAddress: addr } = order;

  return (
    <main className="checkout-page">
      <section className="checkout-confirmation">
        <span className="checkout-badge">Order Confirmed</span>
        <h1>Thank you, {addr.fullName}!</h1>
        <p className="checkout-order-id">
          Order ID: <strong>{order.orderNumber}</strong>
        </p>
        <p className="checkout-subtext">
          Total Paid / Payable: <strong>{formatInr(order.totalAmount)}</strong>{" "}
          ({order.paymentMethod}) · Status: <strong>{order.status}</strong>
        </p>
        <p className="checkout-address-note">
          Delivering to {addr.addressLine1}, {addr.city}, {addr.state} -{" "}
          {addr.postalCode}
        </p>

        <div className="checkout-actions-row">
          <Link href="/explore" className="checkout-primary-btn">
            Continue Shopping
          </Link>
          <Link href="/explore/try-on" className="checkout-secondary-btn">
            Try More Outfits
          </Link>
          <Link href="/order" className="checkout-primary-btn">
            View My Orders
          </Link>
        </div>
      </section>
    </main>
  );
}