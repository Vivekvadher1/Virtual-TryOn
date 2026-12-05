"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { getAuthHeaders, getAuthToken, getStoredUser } from "@/utils/auth";

type PaymentMethod = "COD" | "UPI" | "CARD";

interface ShippingForm {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
}

interface PlacedOrderSummary {
  orderNumber: string;
  totalAmount: number;
  paymentMethod: string;
  status: string;
  shippingAddress: ShippingForm;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

// Formats a numeric amount in Indian Rupees
function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

// Renders the checkout page with shipping form, payment option, order summary, and confirmation state
export default function CheckoutPage() {
  const { items, subtotal, clearCartLocal } = useCart();

  const [form, setForm] = useState<ShippingForm>({
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
  });

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderSummary | null>(
    null,
  );

  // Pre-fills customer name if signed in and no name has been typed yet
  useEffect(() => {
    const user = getStoredUser();
    if (user?.name) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || "",
      }));
    }
  }, []);

  // Updates an individual shipping form field
  function handleFieldChange(field: keyof ShippingForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errorMsg) setErrorMsg("");
  }

  // Submits the order to the backend and clears cart state on success
  async function handlePlaceOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");

    if (items.length === 0) {
      setErrorMsg("Your cart is empty.");
      return;
    }

    if (!getAuthToken()) {
      setErrorMsg("Please sign in first to place your order.");
      return;
    }

    if (
      !form.fullName.trim() ||
      !form.phone.trim() ||
      !form.addressLine1.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.postalCode.trim()
    ) {
      setErrorMsg("Please fill in all required shipping details.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/api/orders`, {
        method: "POST",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          shippingAddress: {
            ...form,
            country: "India",
          },
          paymentMethod,
          items,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (res.status === 401) {
          setErrorMsg(
            "Please sign in first to save your order in your account.",
          );
        } else {
          setErrorMsg(
            data.message || "Could not place your order. Please try again.",
          );
        }
        return;
      }

      const created = data.data;
      setPlacedOrder({
        orderNumber: created.orderNumber,
        totalAmount: created.totalAmount,
        paymentMethod: created.paymentMethod,
        status: created.status,
        shippingAddress: created.shippingAddress,
      });

      clearCartLocal();
    } catch {
      setErrorMsg(
        "Network error while placing order. Please check your connection.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const deliveryFee = items.length > 0 && subtotal < 1999 ? 99 : 0;
  const totalPayable = subtotal + deliveryFee;

  if (placedOrder) {
    return (
      <main className="checkout-page">
        <section className="checkout-confirmation">
          <span className="checkout-badge">Order Confirmed</span>
          <h1>Thank you, {placedOrder.shippingAddress.fullName}!</h1>
          <p className="checkout-order-id">
            Order ID: <strong>{placedOrder.orderNumber}</strong>
          </p>
          <p className="checkout-subtext">
            Total Paid / Payable:{" "}
            <strong>{formatInr(placedOrder.totalAmount)}</strong> (
            {placedOrder.paymentMethod}) · Status:{" "}
            <strong>{placedOrder.status}</strong>
          </p>
          <p className="checkout-address-note">
            Delivering to {placedOrder.shippingAddress.addressLine1},{" "}
            {placedOrder.shippingAddress.city},{" "}
            {placedOrder.shippingAddress.state} -{" "}
            {placedOrder.shippingAddress.postalCode}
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

  if (items.length === 0) {
    return (
      <main className="checkout-page">
        <section className="checkout-empty">
          <h1>Nothing to Checkout</h1>
          <p>Your shopping bag is currently empty.</p>
          <Link href="/explore" className="checkout-primary-btn">
            Explore Catalog
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="checkout-header">
        <Link href="/cart" className="checkout-back-link">
          ← Back to Cart
        </Link>
        <h1>Checkout</h1>
      </div>

      <section className="checkout-layout">
        <form className="checkout-form-card" onSubmit={handlePlaceOrder}>
          <h2>Shipping Details</h2>

          {errorMsg && <div className="checkout-error">{errorMsg}</div>}

          <div className="checkout-grid-2">
            <label className="checkout-field">
              <span>Full Name *</span>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => handleFieldChange("fullName", e.target.value)}
                placeholder="Enter recipient name"
                required
              />
            </label>

            <label className="checkout-field">
              <span>Phone Number *</span>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => handleFieldChange("phone", e.target.value)}
                placeholder="10-digit mobile number"
                required
              />
            </label>
          </div>

          <label className="checkout-field">
            <span>Street Address / House No. *</span>
            <input
              type="text"
              value={form.addressLine1}
              onChange={(e) =>
                handleFieldChange("addressLine1", e.target.value)
              }
              placeholder="Flat / House no., street, locality"
              required
            />
          </label>

          <label className="checkout-field">
            <span>Landmark / Apartment (Optional)</span>
            <input
              type="text"
              value={form.addressLine2}
              onChange={(e) =>
                handleFieldChange("addressLine2", e.target.value)
              }
              placeholder="Nearby landmark or building name"
            />
          </label>

          <div className="checkout-grid-3">
            <label className="checkout-field">
              <span>City *</span>
              <input
                type="text"
                value={form.city}
                onChange={(e) => handleFieldChange("city", e.target.value)}
                placeholder="City"
                required
              />
            </label>

            <label className="checkout-field">
              <span>State *</span>
              <input
                type="text"
                value={form.state}
                onChange={(e) => handleFieldChange("state", e.target.value)}
                placeholder="State"
                required
              />
            </label>

            <label className="checkout-field">
              <span>PIN Code *</span>
              <input
                type="text"
                value={form.postalCode}
                onChange={(e) =>
                  handleFieldChange("postalCode", e.target.value)
                }
                placeholder="6-digit PIN"
                required
              />
            </label>
          </div>

          <h2 className="checkout-section-gap">Payment Method</h2>
          <div className="checkout-payment-options">
            {(
              [
                { id: "COD", label: "Cash on Delivery (COD)" },
                { id: "UPI", label: "UPI" },
                { id: "CARD", label: "Credit / Debit Card" },
              ] as const
            ).map((option) => (
              <label
                key={option.id}
                className={`checkout-payment-pill ${
                  paymentMethod === option.id ? "active" : ""
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={option.id}
                  checked={paymentMethod === option.id}
                  onChange={() => setPaymentMethod(option.id)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>

          <button
            type="submit"
            className="checkout-submit-btn"
            disabled={submitting}
          >
            {submitting
              ? "Placing Order..."
              : `Place Order · ${formatInr(totalPayable)}`}
          </button>
        </form>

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
      </section>
    </main>
  );
}
