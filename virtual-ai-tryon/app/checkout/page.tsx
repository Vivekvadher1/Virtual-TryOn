
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  FiArrowRight,
  FiLock,
  FiMapPin,
  FiPackage,
  FiShield,
} from "react-icons/fi";
import { useCart } from "@/context/CartContext";
import { getAuthHeaders, getAuthToken, getStoredUser } from "@/utils/auth";
import { calculateOrderTotals, formatInr } from "@/utils/pricing";
import CheckoutSummary from "@/components/checkout/CheckoutSummary";
import OrderConfirmation, {
  PlacedOrderData,
  ShippingAddressData,
} from "@/components/checkout/OrderConfirmation";
import BackButton from "@/components/ui/BackButton";
import { gsap, useGSAP } from "@/lib/gsap";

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

const PAYMENT_OPTIONS: ReadonlyArray<{
  id: PaymentMethod;
  label: string;
  description: string;
}> = [
  {
    id: "COD",
    label: "Cash on Delivery",
    description: "Pay when your order arrives",
  },
  {
    id: "UPI",
    label: "UPI",
    description: "Pay using your UPI app",
  },
  {
    id: "CARD",
    label: "Credit / Debit Card",
    description: "Pay using your bank card",
  },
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
  const pageRef = useRef<HTMLElement>(null);
  const { items, subtotal, clearCartLocal } = useCart();

  const [form, setForm] = useState<ShippingAddressData>(INITIAL_FORM);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderData | null>(null);

  // Autofill the recipient name after mounting without updating state
  // synchronously inside the effect.
  useEffect(() => {
    const autofillTimer = window.setTimeout(() => {
      const user = getStoredUser();

      if (user?.name) {
        setForm((prev) => ({
          ...prev,
          fullName: prev.fullName || user.name || "",
        }));
      }
    }, 0);

    return () => {
      window.clearTimeout(autofillTimer);
    };
  }, []);

  useGSAP(
    () => {
      const elements = gsap.utils.toArray<HTMLElement>(".checkout-reveal");

      if (!elements.length) return;

      gsap.fromTo(
        elements,
        {
          y: 24,
          opacity: 0,
        },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.1,
          ease: "power3.out",
          clearProps: "all",
        },
      );
    },
    { scope: pageRef },
  );

  function handleFieldChange(
    field: keyof ShippingAddressData,
    value: string,
  ) {
    setForm((prev) => ({ ...prev, [field]: value }));

    if (errorMsg) {
      setErrorMsg("");
    }
  }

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

    if (REQUIRED_FIELDS.some((field) => !form[field].trim())) {
      setErrorMsg("Please fill in all required shipping details.");
      return;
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
      <main className="checkout-page checkout-page--empty">
        <section className="checkout-empty checkout-reveal">
          <span className="checkout-overline">YOUR SHOPPING JOURNEY</span>
          <div className="checkout-empty-icon">
            <FiPackage aria-hidden="true" />
          </div>
          <h1>Nothing to checkout yet.</h1>
          <p>
            Your shopping bag is waiting for something you love. Explore the
            collection and find your next favourite look.
          </p>
          <Link href="/explore" className="checkout-primary-btn">
            Explore Collection
            <FiArrowRight aria-hidden="true" />
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="checkout-page" ref={pageRef}>
      <header className="checkout-header checkout-reveal">
        <div className="checkout-header-top">
          <BackButton href="/cart" label="Back to Bag" />
          <span className="checkout-secure-note">
            <FiLock aria-hidden="true" />
            Secure checkout
          </span>
        </div>

        <div className="checkout-heading-row">
          <div>
            <span className="checkout-overline">ALMOST YOURS</span>
            <h1>Complete your order.</h1>
            <p>
              A few details, and your next favourite look will be on its way.
            </p>
          </div>

          <div className="checkout-progress" aria-label="Checkout progress">
            <div className="checkout-progress-step is-complete">
              <span>01</span>
              <small>Bag</small>
            </div>
            <span className="checkout-progress-line is-active" />
            <div className="checkout-progress-step is-current">
              <span>02</span>
              <small>Checkout</small>
            </div>
            <span className="checkout-progress-line" />
            <div className="checkout-progress-step">
              <span>03</span>
              <small>Done</small>
            </div>
          </div>
        </div>
      </header>

      <section className="checkout-layout">
        <form
          className="checkout-form-card checkout-reveal"
          onSubmit={handlePlaceOrder}
        >
          <div className="checkout-section-heading">
            <div className="checkout-section-icon">
              <FiMapPin aria-hidden="true" />
            </div>
            <div>
              <span className="checkout-overline">DELIVERY INFORMATION</span>
              <h2>Where should we send it?</h2>
              <p>Enter the address where you would like your order delivered.</p>
            </div>
          </div>

          {errorMsg && (
            <div role="alert" className="checkout-error">
              <span className="checkout-error-mark">!</span>
              <div>
                <p>{errorMsg}</p>
                {errorMsg.toLowerCase().includes("stock") && (
                  <Link href="/cart" className="checkout-inline-link">
                    Review quantities in Cart
                  </Link>
                )}
              </div>
            </div>
          )}

          <div className="checkout-form-fields">
            <div className="checkout-grid-2">
              <label className="checkout-field">
                <span>
                  Full name <b>*</b>
                </span>
                <input
                  type="text"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={(e) =>
                    handleFieldChange("fullName", e.target.value)
                  }
                  placeholder="Name of recipient"
                  required
                />
              </label>

              <label className="checkout-field">
                <span>
                  Phone number <b>*</b>
                </span>
                <input
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  placeholder="10-digit mobile number"
                  required
                />
              </label>
            </div>

            <label className="checkout-field">
              <span>
                Street address / House no. <b>*</b>
              </span>
              <input
                type="text"
                autoComplete="address-line1"
                value={form.addressLine1}
                onChange={(e) =>
                  handleFieldChange("addressLine1", e.target.value)
                }
                placeholder="Flat, house number, street and locality"
                required
              />
            </label>

            <label className="checkout-field">
              <span>
                Landmark / Apartment <small>OPTIONAL</small>
              </span>
              <input
                type="text"
                autoComplete="address-line2"
                value={form.addressLine2}
                onChange={(e) =>
                  handleFieldChange("addressLine2", e.target.value)
                }
                placeholder="Nearby landmark or building name"
              />
            </label>

            <div className="checkout-grid-3">
              <label className="checkout-field">
                <span>
                  City <b>*</b>
                </span>
                <input
                  type="text"
                  autoComplete="address-level2"
                  value={form.city}
                  onChange={(e) => handleFieldChange("city", e.target.value)}
                  placeholder="City"
                  required
                />
              </label>

              <label className="checkout-field">
                <span>
                  State <b>*</b>
                </span>
                <input
                  type="text"
                  autoComplete="address-level1"
                  value={form.state}
                  onChange={(e) => handleFieldChange("state", e.target.value)}
                  placeholder="State"
                  required
                />
              </label>

              <label className="checkout-field">
                <span>
                  PIN code <b>*</b>
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  value={form.postalCode}
                  onChange={(e) =>
                    handleFieldChange("postalCode", e.target.value)
                  }
                  placeholder="6-digit PIN"
                  required
                />
              </label>
            </div>
          </div>

          <div className="checkout-payment-section">
            <div className="checkout-section-heading">
              <div className="checkout-section-icon">
                <FiShield aria-hidden="true" />
              </div>
              <div>
                <span className="checkout-overline">PAYMENT PREFERENCE</span>
                <h2>How would you like to pay?</h2>
                <p>Select your preferred payment method.</p>
              </div>
            </div>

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
                  <span className="checkout-payment-radio" />
                  <span className="checkout-payment-copy">
                    <strong>{option.label}</strong>
                    <small>{option.description}</small>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="checkout-submit-area">
            <button
              type="submit"
              className="checkout-submit-btn"
              disabled={submitting}
            >
              <span>
                {submitting
                  ? "Placing your order..."
                  : `Place order · ${formatInr(totalPayable)}`}
              </span>
              {!submitting && <FiArrowRight aria-hidden="true" />}
            </button>

            <p className="checkout-submit-note">
              <FiLock aria-hidden="true" />
              Your order details are securely submitted.
            </p>
          </div>
        </form>

        <div className="checkout-reveal">
          <CheckoutSummary
            items={items}
            subtotal={subtotal}
            deliveryFee={deliveryFee}
            totalPayable={totalPayable}
          />
        </div>
      </section>
    </main>
  );
}
