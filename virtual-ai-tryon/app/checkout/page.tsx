"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { getAuthHeaders, getAuthToken, getStoredUser } from "@/utils/auth";
import { calculateOrderTotals, formatInr } from "@/utils/pricing";
import CheckoutSummary from "@/components/checkout/CheckoutSummary";
import OrderConfirmation, {
  PlacedOrderData,
  ShippingAddressData,
} from "@/components/checkout/OrderConfirmation";
import BackButton from "@/components/ui/BackButton";

type PaymentMethod = "COD" | "UPI" | "CARD";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

const INITIAL_FORM: ShippingAddressData = {
  fullName: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
};

const PAYMENT_OPTIONS: ReadonlyArray<{ id: PaymentMethod; label: string }> = [
  { id: "COD", label: "Cash on Delivery (COD)" },
  { id: "UPI", label: "UPI" },
  { id: "CARD", label: "Credit / Debit Card" },
];

const REQUIRED_FIELDS: ReadonlyArray<keyof ShippingAddressData> = [
  "fullName",
  "phone",
  "addressLine1",
  "city",
  "state",
  "postalCode",
];

export default function CheckoutPage() {
  const { items, subtotal, clearCartLocal } = useCart();

  const [form, setForm] = useState<ShippingAddressData>(INITIAL_FORM);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderData | null>(null);

  useEffect(() => {
    const user = getStoredUser();
    if (user?.name) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || "",
      }));
    }
  }, []);

  function handleFieldChange(field: keyof ShippingAddressData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errorMsg) setErrorMsg("");
  }

  async function handlePlaceOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");

    if (items.length === 0) return setErrorMsg("Your cart is empty.");
    if (!getAuthToken()) {
      return setErrorMsg("Please sign in first to place your order.");
    }
    if (REQUIRED_FIELDS.some((field) => !form[field].trim())) {
      return setErrorMsg("Please fill in all required shipping details.");
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/orders`, {
        method: "POST",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          shippingAddress: { ...form, country: "India" },
          paymentMethod,
          items,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(
          res.status === 401
            ? "Please sign in first to save your order in your account."
            : data.message || "Could not place your order. Please try again.",
        );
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

  const { deliveryFee, totalPayable } = calculateOrderTotals(
    subtotal,
    items.length,
  );

  if (placedOrder) {
    return <OrderConfirmation order={placedOrder} />;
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
        <BackButton href="/cart" label="Back to Cart" />
        <h1>Checkout</h1>
      </div>

      <section className="checkout-layout">
        <form className="checkout-form-card" onSubmit={handlePlaceOrder}>
          <h2>Shipping Details</h2>

          {errorMsg && (
            <div role="alert" className="checkout-error">
              <p>{errorMsg}</p>
              {errorMsg.toLowerCase().includes("stock") && (
                <Link href="/cart" className="checkout-inline-link">
                  Review quantities in Cart
                </Link>
              )}
            </div>
          )}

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
              onChange={(e) => handleFieldChange("addressLine1", e.target.value)}
              placeholder="Flat / House no., street, locality"
              required
            />
          </label>

          <label className="checkout-field">
            <span>Landmark / Apartment (Optional)</span>
            <input
              type="text"
              value={form.addressLine2}
              onChange={(e) => handleFieldChange("addressLine2", e.target.value)}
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
            {PAYMENT_OPTIONS.map((option) => (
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

        <CheckoutSummary
          items={items}
          subtotal={subtotal}
          deliveryFee={deliveryFee}
          totalPayable={totalPayable}
        />
      </section>
    </main>
  );
}