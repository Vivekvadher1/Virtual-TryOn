"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getAuthHeaders, getAuthToken } from "@/utils/auth";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import BackButton from "@/components/ui/BackButton";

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

interface OrderRecord {
  _id: string;
  orderNumber: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: "Placed" | "Confirmed" | "Shipped" | "Delivered" | "Cancelled";
  createdAt: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

// Formats a numeric amount in Indian Rupees
function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

// Formats an ISO timestamp into a readable Indian date string
function formatOrderDate(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

// Renders the signed-in customer's past orders fetched from GET /api/orders
export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUnauthenticated, setIsUnauthenticated] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Loads the user's order history when the page mounts
  useEffect(() => {
    // Fetches authenticated orders from the Express backend
    async function loadOrders() {
      const token = getAuthToken();
      if (!token) {
        setIsUnauthenticated(true);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMsg("");

        const res = await fetch(`${API_BASE}/api/orders`, {
          method: "GET",
          headers: getAuthHeaders(),
        });

        if (res.status === 401) {
          setIsUnauthenticated(true);
          return;
        }

        const payload = await res.json();
        if (!res.ok || !payload.success) {
          throw new Error(payload.message || "Unable to load your orders.");
        }

        setOrders(Array.isArray(payload.data) ? payload.data : []);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to fetch order history.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, []);

  if (loading) {
    return (
      <main className="orders-page">
        <section className="orders-state-card">
          <LoadingSpinner label="Loading your orders..." />
        </section>
      </main>
    );
  }

  if (isUnauthenticated) {
    return (
      <main className="orders-page">
        <section className="orders-state-card">
          <h1>Sign In to View Orders</h1>
          <p>
            Log in to your account to track placed orders and view past
            purchases.
          </p>
          <Link href="/login" className="orders-primary-btn">
            Login / Sign Up
          </Link>
        </section>
      </main>
    );
  }

  if (errorMsg) {
    return (
      <main className="orders-page">
        <section className="orders-state-card">
          <h1>Unable to Load Orders</h1>
          <p>{errorMsg}</p>
          <BackButton href="/explore" label="Back to Explore" />
        </section>
      </main>
    );
  }

  return (
    <main className="orders-page">
      <div className="orders-header">
        <div>
          <BackButton href="/explore" label="Back to Explore" />
          <h1>My Orders</h1>
        </div>
        <span className="orders-count-pill">
          {orders.length} {orders.length === 1 ? "Order" : "Orders"}
        </span>
      </div>

      {orders.length === 0 ? (
        <section className="orders-state-card">
          <h2>No Orders Yet</h2>
          <p>
            Once you place an order from your shopping bag, it will appear here
            with full item and delivery details.
          </p>
          <Link href="/explore" className="orders-primary-btn">
            Start Shopping
          </Link>
        </section>
      ) : (
        <section className="orders-list">
          {orders.map((order) => {
            const statusSlug = order.status.toLowerCase();

            return (
              <article key={order._id} className="order-card">
                <div className="order-card-header">
                  <div className="order-meta-group">
                    <div>
                      <span className="order-meta-label">Order ID</span>
                      <strong className="order-meta-value">
                        {order.orderNumber}
                      </strong>
                    </div>

                    <div>
                      <span className="order-meta-label">Placed On</span>
                      <strong className="order-meta-value">
                        {formatOrderDate(order.createdAt)}
                      </strong>
                    </div>

                    <div>
                      <span className="order-meta-label">Payment</span>
                      <strong className="order-meta-value">
                        {order.paymentMethod}
                      </strong>
                    </div>

                    <div>
                      <span className="order-meta-label">Total</span>
                      <strong className="order-meta-value">
                        {formatInr(order.totalAmount)}
                      </strong>
                    </div>
                  </div>

                  <span
                    className={`order-status-badge order-status-badge--${statusSlug}`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="order-items-list">
                  {order.items.map((item) => (
                    <div key={item.variantKey} className="order-item-row">
                      <Link
                        href={`/explore/${item.product}${
                          item.color
                            ? `?color=${encodeURIComponent(item.color)}`
                            : ""
                        }`}
                        className="order-item-thumb"
                      >
                        {item.imageUrl ? (
                          <Image
                            src={item.imageUrl}
                            alt={item.productName}
                            width={68}
                            height={84}
                            className="order-item-img"
                          />
                        ) : (
                          <div className="order-item-placeholder">No Img</div>
                        )}
                      </Link>

                      <div className="order-item-info">
                        <Link
                          href={`/explore/${item.product}${
                            item.color
                              ? `?color=${encodeURIComponent(item.color)}`
                              : ""
                          }`}
                          className="order-item-name"
                        >
                          {item.productName}
                        </Link>
                        <div className="order-item-tags">
                          {item.color && <span>Color: {item.color}</span>}
                          {item.size && <span>Size: {item.size}</span>}
                          <span>Qty: {item.quantity}</span>
                        </div>
                      </div>

                      <strong className="order-item-price">
                        {formatInr(item.price * item.quantity)}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="order-card-footer">
                  <p className="order-shipping-summary">
                    <strong>Deliver to:</strong>{" "}
                    {order.shippingAddress.fullName} (
                    {order.shippingAddress.phone}) —{" "}
                    {order.shippingAddress.addressLine1},{" "}
                    {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                    - {order.shippingAddress.postalCode}
                  </p>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
