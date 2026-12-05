"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getAuthHeaders, getAuthToken, getStoredUser } from "@/utils/auth";

type OrderStatus =
  | "Placed"
  | "Confirmed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

interface OrderItem {
  variantKey: string;
  product: string;
  productName: string;
  color?: string;
  size?: string;
  price: number;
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

interface AdminOrder {
  _id: string;
  orderNumber: string;
  user?: {
    name?: string;
    email?: string;
  } | null;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
}

const STATUS_OPTIONS: OrderStatus[] = [
  "Placed",
  "Confirmed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

// Formats a numeric amount in Indian Rupees
function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

// Formats an order timestamp into a readable date string
function formatDate(isoDate: string): string {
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

// Renders the admin order management view with status filters and live status updates
export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Loads all orders for admin review on initial mount
  useEffect(() => {
    // Fetches orders from GET /api/orders/admin after verifying admin role
    async function loadAdminOrders() {
      const token = getAuthToken();
      const storedUser = getStoredUser();

      if (!token) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }

      if (storedUser && storedUser.role !== "admin") {
        setAccessDenied(true);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMsg("");

        const res = await fetch(`${API_BASE}/api/orders/admin`, {
          method: "GET",
          headers: getAuthHeaders(),
        });

        if (res.status === 401 || res.status === 403) {
          setAccessDenied(true);
          return;
        }

        const payload = await res.json();
        if (!res.ok || !payload.success) {
          throw new Error(payload.message || "Unable to load admin orders.");
        }

        setOrders(Array.isArray(payload.data) ? payload.data : []);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to fetch orders.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadAdminOrders();
  }, []);

  // Updates an order's fulfillment status via PATCH /api/orders/:id/status
  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    setUpdatingId(orderId);
    setErrorMsg("");

    try {
      const res = await fetch(`${API_BASE}/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ status: nextStatus }),
      });

      const payload = await res.json();
      if (!res.ok || !payload.success) {
        throw new Error(payload.message || "Failed to update order status.");
      }

      setOrders((prev) =>
        prev.map((order) =>
          order._id === orderId ? { ...order, status: nextStatus } : order,
        ),
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not update status.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  // Filters orders by selected status tab
  const filteredOrders = useMemo(() => {
    if (statusFilter === "All") return orders;
    return orders.filter((order) => order.status === statusFilter);
  }, [orders, statusFilter]);

  if (loading) {
    return (
      <main className="admin-orders-page">
        <section className="admin-orders-state">
          <p>Loading orders...</p>
        </section>
      </main>
    );
  }

  if (accessDenied) {
    return (
      <main className="admin-orders-page">
        <section className="admin-orders-state">
          <h1>Admin Access Required</h1>
          <p>Sign in with an admin account to manage customer orders.</p>
          <Link href="/login" className="admin-orders-btn">
            Go to Login
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-orders-page">
      <div className="admin-orders-header">
        <div>
          <Link href="/admin" className="admin-orders-back">
            ← Back to Admin Panel
          </Link>
          <h1>Order Management</h1>
        </div>

        <div className="admin-orders-filters" role="group" aria-label="Filter by status">
          {["All", ...STATUS_OPTIONS].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`admin-filter-btn ${
                statusFilter === tab ? "active" : ""
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && <div className="admin-orders-error">{errorMsg}</div>}

      {filteredOrders.length === 0 ? (
        <section className="admin-orders-state">
          <h2>No Matching Orders</h2>
          <p>No customer orders match the selected filter right now.</p>
        </section>
      ) : (
        <section className="admin-orders-list">
          {filteredOrders.map((order) => {
            const statusSlug = order.status.toLowerCase();

            return (
              <article key={order._id} className="admin-order-card">
                <div className="admin-order-top">
                  <div className="admin-order-meta">
                    <div>
                      <span>Order ID</span>
                      <strong>{order.orderNumber}</strong>
                    </div>
                    <div>
                      <span>Date</span>
                      <strong>{formatDate(order.createdAt)}</strong>
                    </div>
                    <div>
                      <span>Customer</span>
                      <strong>
                        {order.shippingAddress?.fullName ||
                          order.user?.name ||
                          "Customer"}
                      </strong>
                    </div>
                    <div>
                      <span>Payment</span>
                      <strong>{order.paymentMethod}</strong>
                    </div>
                    <div>
                      <span>Total</span>
                      <strong>{formatInr(order.totalAmount)}</strong>
                    </div>
                  </div>

                  <div className="admin-order-controls">
                    <span
                      className={`admin-status-pill admin-status-pill--${statusSlug}`}
                    >
                      {order.status}
                    </span>

                    <select
                      aria-label={`Change status for order ${order.orderNumber}`}
                      value={order.status}
                      disabled={updatingId === order._id}
                      onChange={(e) =>
                        handleStatusChange(
                          order._id,
                          e.target.value as OrderStatus,
                        )
                      }
                      className="admin-status-select"
                    >
                      {STATUS_OPTIONS.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="admin-order-body">
                  <ul className="admin-order-items">
                    {order.items.map((item) => (
                      <li key={item.variantKey}>
                        <span>
                          <strong>{item.productName}</strong>{" "}
                          {[item.color, item.size].filter(Boolean).length > 0 &&
                            `(${[item.color, item.size].filter(Boolean).join(", ")})`}{" "}
                          × {item.quantity}
                        </span>
                        <strong>{formatInr(item.price * item.quantity)}</strong>
                      </li>
                    ))}
                  </ul>

                  <p className="admin-order-address">
                    <strong>Shipping:</strong> {order.shippingAddress.addressLine1},{" "}
                    {order.shippingAddress.city}, {order.shippingAddress.state} -{" "}
                    {order.shippingAddress.postalCode} ·{" "}
                    {order.shippingAddress.phone}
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