"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FiArrowUpRight,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiCreditCard,
  FiMapPin,
  FiPackage,
  FiShoppingBag,
  FiTruck,
  FiXCircle,
} from "react-icons/fi";
import { getAuthHeaders, getAuthToken } from "@/utils/auth";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import BackButton from "@/components/ui/BackButton";
import { gsap, useGSAP } from "@/lib/gsap";

interface OrderItem {
  variantKey: string;
  product: string;
  productName: string;
  color?: string;
  size?: string;
  price: number;
  imageUrl?: string;
  quantity: number;
}

interface ShippingAddress {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
}

type OrderStatus =
  | "Placed"
  | "Confirmed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

interface OrderRecord {
  _id: string;
  orderNumber: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function formatOrderDate(isoDate: string): string {
  if (!isoDate) return "Date unavailable";

  const date = new Date(isoDate);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusDetails(status: OrderStatus) {
  switch (status) {
    case "Placed":
      return {
        label: "Order placed",
        description: "Your order has been received.",
        className: "placed",
        Icon: FiClock,
      };
    case "Confirmed":
      return {
        label: "Confirmed",
        description: "Your order is confirmed.",
        className: "confirmed",
        Icon: FiCheckCircle,
      };
    case "Shipped":
      return {
        label: "On the way",
        description: "Your order has been shipped.",
        className: "shipped",
        Icon: FiTruck,
      };
    case "Delivered":
      return {
        label: "Delivered",
        description: "Your order has reached you.",
        className: "delivered",
        Icon: FiCheckCircle,
      };
    case "Cancelled":
      return {
        label: "Cancelled",
        description: "This order was cancelled.",
        className: "cancelled",
        Icon: FiXCircle,
      };
    default:
      return {
        label: status,
        description: "Order status update.",
        className: "placed",
        Icon: FiPackage,
      };
  }
}

function getItemProductHref(item: OrderItem): string {
  const colorQuery = item.color
    ? `?color=${encodeURIComponent(item.color)}`
    : "";

  return `/explore/${item.product}${colorQuery}`;
}

function OrderCard({ order }: { order: OrderRecord }) {
  const status = getStatusDetails(order.status);
  const StatusIcon = status.Icon;

  const address = order.shippingAddress;
  const addressParts = [
    address.addressLine1,
    address.addressLine2,
    address.city,
    address.state,
    address.postalCode,
  ].filter(Boolean);

  return (
    <article className="order-card">
      <div className="order-card-top">
        <div className="order-card-identity">
          <div className="order-card-icon" aria-hidden="true">
            <FiPackage />
          </div>

          <div className="order-card-heading">
            <span className="order-card-overline">Order reference</span>
            <h2>{order.orderNumber}</h2>
          </div>
        </div>

        <div
          className={`order-status order-status--${status.className}`}
          aria-label={`Order status: ${status.label}`}
        >
          <span className="order-status-pulse" aria-hidden="true" />
          <StatusIcon aria-hidden="true" />
          <span>{status.label}</span>
        </div>
      </div>

      <div className="order-card-meta">
        <div className="order-meta-item">
          <span className="order-meta-icon" aria-hidden="true">
            <FiCalendar />
          </span>
          <span className="order-meta-copy">
            <span className="order-meta-label">Placed on</span>
            <strong>{formatOrderDate(order.createdAt)}</strong>
          </span>
        </div>

        <div className="order-meta-item">
          <span className="order-meta-icon" aria-hidden="true">
            <FiCreditCard />
          </span>
          <span className="order-meta-copy">
            <span className="order-meta-label">Payment method</span>
            <strong>{order.paymentMethod}</strong>
          </span>
        </div>

        <div className="order-meta-item order-meta-total">
          <span className="order-meta-copy">
            <span className="order-meta-label">Order total</span>
            <strong>{formatInr(order.totalAmount)}</strong>
          </span>
        </div>
      </div>

      <div className="order-items-section">
        <div className="order-section-heading">
          <div>
            <span className="order-section-kicker">Your selection</span>
            <h3>
              {order.items.length} {order.items.length === 1 ? "item" : "items"}
            </h3>
          </div>
          <span className="order-items-caption">
            {order.deliveryFee === 0
              ? "Free delivery applied"
              : `Delivery ${formatInr(order.deliveryFee)}`}
          </span>
        </div>

        <div className="order-items-list">
          {order.items.map((item) => (
            <div key={item.variantKey} className="order-item-row">
              <Link
                href={getItemProductHref(item)}
                className="order-item-thumb"
                aria-label={`View ${item.productName}`}
              >
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.productName}
                    width={88}
                    height={112}
                    className="order-item-img"
                    sizes="88px"
                  />
                ) : (
                  <span className="order-item-placeholder">
                    <FiShoppingBag aria-hidden="true" />
                    <span>No image</span>
                  </span>
                )}
              </Link>

              <div className="order-item-info">
                <Link
                  href={getItemProductHref(item)}
                  className="order-item-name"
                >
                  <span>{item.productName}</span>
                  <FiArrowUpRight aria-hidden="true" />
                </Link>

                <div className="order-item-tags">
                  {item.color && (
                    <span className="order-tag">
                      <span className="order-tag-label">Color</span>
                      {item.color}
                    </span>
                  )}
                  {item.size && (
                    <span className="order-tag">
                      <span className="order-tag-label">Size</span>
                      {item.size}
                    </span>
                  )}
                  <span className="order-tag">
                    <span className="order-tag-label">Qty</span>
                    {item.quantity}
                  </span>
                </div>
              </div>

              <div className="order-item-price">
                <span className="order-item-price-label">Item total</span>
                <strong>{formatInr(item.price * item.quantity)}</strong>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="order-card-bottom">
        <div className="order-delivery-heading">
          <span className="order-delivery-icon" aria-hidden="true">
            <FiMapPin />
          </span>
          <div>
            <span className="order-section-kicker">Delivery address</span>
            <h3>{address.fullName}</h3>
          </div>
        </div>

        <div className="order-delivery-details">
          <p>{addressParts.join(", ")}</p>
          <span className="order-delivery-phone">{address.phone}</span>
        </div>

        <div className="order-delivery-status">
          <span
            className={`order-delivery-status-dot order-delivery-status-dot--${status.className}`}
            aria-hidden="true"
          />
          <span>{status.description}</span>
        </div>
      </div>
    </article>
  );
}

export default function OrdersPage() {
  const pageRef = useRef<HTMLElement>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUnauthenticated, setIsUnauthenticated] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      await Promise.resolve();

      if (!active) return;

      const token = getAuthToken();

      if (!token) {
        setIsUnauthenticated(true);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setIsUnauthenticated(false);
        setErrorMsg("");

        const res = await fetch(`${API_BASE}/api/orders`, {
          method: "GET",
          headers: getAuthHeaders(),
        });

        if (!active) return;

        if (res.status === 401) {
          setIsUnauthenticated(true);
          setOrders([]);
          return;
        }

        const payload = await res.json();

        if (!active) return;

        if (!res.ok || !payload.success) {
          throw new Error(payload.message || "Unable to load your orders.");
        }

        setOrders(Array.isArray(payload.data) ? payload.data : []);
      } catch (err) {
        if (!active) return;

        setErrorMsg(
          err instanceof Error ? err.message : "Failed to fetch order history.",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadOrders();

    return () => {
      active = false;
    };
  }, [retryKey]);

  useGSAP(
    () => {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (reduceMotion || loading || isUnauthenticated || errorMsg) return;

      gsap.fromTo(
        ".orders-intro-content",
        { opacity: 0, y: 22 },
        {
          opacity: 1,
          y: 0,
          duration: 0.75,
          ease: "power3.out",
          clearProps: "transform",
        },
      );

      if (orders.length > 0) {
        gsap.fromTo(
          ".order-card",
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.12,
            delay: 0.12,
            ease: "power3.out",
            clearProps: "transform",
          },
        );
      }
    },
    {
      scope: pageRef,
      dependencies: [orders, loading, isUnauthenticated, errorMsg],
      revertOnUpdate: true,
    },
  );

  if (loading) {
    return (
      <main className="orders-page orders-page--state">
        <section className="orders-state-card" aria-live="polite">
          <LoadingSpinner label="Loading your orders..." />
        </section>
      </main>
    );
  }

  if (isUnauthenticated) {
    return (
      <main className="orders-page orders-page--state">
        <section className="orders-state-card">
          <div className="orders-state-icon" aria-hidden="true">
            <FiPackage />
          </div>
          <span className="orders-state-kicker">Your wardrobe journey</span>
          <h1>Sign in to view your orders</h1>
          <p>
            Your purchases and delivery updates are waiting in your account.
            Sign in to pick up where you left off.
          </p>
          <Link href="/login?redirect=%2Forder" className="orders-primary-btn">
            Sign in to your account
            <FiArrowUpRight aria-hidden="true" />
          </Link>
          <Link href="/explore" className="orders-secondary-link">
            Continue exploring
          </Link>
        </section>
      </main>
    );
  }

  if (errorMsg) {
    return (
      <main className="orders-page orders-page--state">
        <section className="orders-state-card">
          <div className="orders-state-icon orders-state-icon--error">
            <FiPackage aria-hidden="true" />
          </div>
          <span className="orders-state-kicker">A little interruption</span>
          <h1>We couldn’t load your orders</h1>
          <p>{errorMsg}</p>
          <button
            type="button"
            className="orders-primary-btn"
            onClick={() => setRetryKey((current) => current + 1)}
          >
            Try again
            <FiArrowUpRight aria-hidden="true" />
          </button>
          <div className="orders-state-back">
            <BackButton href="/explore" label="Back to Explore" />
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="orders-page" ref={pageRef}>
      <header className="orders-intro">
        <div className="orders-banner-aura" aria-hidden="true">
          <span className="orders-aura-orb orders-aura-orb--sage" />
          <span className="orders-aura-orb orders-aura-orb--rose" />
        </div>

        <div className="orders-intro-content">
          <div className="orders-breadcrumb">
            <BackButton href="/explore" label="Back to Explore" />
            <span className="orders-breadcrumb-divider" aria-hidden="true">
              /
            </span>
            <span>My account</span>
          </div>

          <div className="orders-heading-row">
            <div className="orders-heading-copy">
              <span className="orders-eyebrow">
                <span className="orders-eyebrow-dot" aria-hidden="true" />
                Your purchases
              </span>
              <h1>
                My Orders<span>.</span>
              </h1>
              <p>
                Every piece you’ve chosen, all in one place. Keep track of your
                purchases and delivery details here.
              </p>
            </div>

            <div className="orders-count-card">
              <span className="orders-count-number">{orders.length}</span>
              <span className="orders-count-label">
                {orders.length === 1 ? "Order placed" : "Orders placed"}
              </span>
            </div>
          </div>
        </div>

        <div className="orders-intro-decoration" aria-hidden="true">
          <span className="orders-decoration-circle orders-decoration-circle--one" />
          <span className="orders-decoration-circle orders-decoration-circle--two" />
          <span className="orders-decoration-line" />
        </div>
      </header>

      {orders.length === 0 ? (
        <section className="orders-state-card orders-empty-card">
          <div className="orders-state-icon" aria-hidden="true">
            <FiShoppingBag />
          </div>
          <span className="orders-state-kicker">A fresh start</span>
          <h2>Your next favourite is out there</h2>
          <p>
            You haven’t placed an order yet. Explore the collection and find
            something that feels like you.
          </p>
          <Link href="/explore" className="orders-primary-btn">
            Explore the collection
            <FiArrowUpRight aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <section className="orders-content">
          <div className="orders-list-heading">
            <div>
              <span className="orders-section-eyebrow">Order history</span>
              <h2>Your purchases</h2>
            </div>
            <span className="orders-list-count">
              {orders.length} {orders.length === 1 ? "record" : "records"}
            </span>
          </div>

          <div className="orders-list">
            {orders.map((order) => (
              <OrderCard key={order._id} order={order} />
            ))}
          </div>
        </section>
      )}

      <footer className="orders-page-footer">
        <span>Need something else?</span>
        <Link href="/explore">
          Discover more styles
          <FiArrowUpRight aria-hidden="true" />
        </Link>
      </footer>
    </main>
  );
}
