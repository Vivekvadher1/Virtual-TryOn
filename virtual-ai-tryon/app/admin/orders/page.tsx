"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FiArrowLeft,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiPackage,
  FiRefreshCw,
  FiSearch,
  FiTruck,
  FiXCircle,
} from "react-icons/fi";
import { getAuthHeaders, getAuthToken, getStoredUser } from "@/utils/auth";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import BackButton from "@/components/ui/BackButton";
import Image from "next/image";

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
  imageUrl?: string;
}

interface ShippingAddress {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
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

const FILTER_OPTIONS = ["All", ...STATUS_OPTIONS] as const;

type OrderFilter = (typeof FILTER_OPTIONS)[number];

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

function formatInr(amount: number): string {
  return `₹${Math.round(Number(amount) || 0).toLocaleString("en-IN")}`;
}

function formatDate(isoDate: string): string {
  if (!isoDate) return "Date unavailable";

  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(isoDate: string): string {
  if (!isoDate) return "";

  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function getPaymentLabel(method: string): string {
  const labels: Record<string, string> = {
    COD: "Cash on Delivery",
    UPI: "UPI",
    CARD: "Card",
  };

  return labels[method] || method || "Not specified";
}

function getStatusClass(status: OrderStatus): string {
  return status.toLowerCase();
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadAdminOrders = useCallback(async (isRefresh = false) => {
    const token = getAuthToken();
    const storedUser = getStoredUser();

    if (!token || (storedUser && storedUser.role !== "admin")) {
      setAccessDenied(true);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setErrorMsg("");
      setSuccessMsg("");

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
      setAccessDenied(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to fetch orders.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    Promise.resolve().then(() => {
      if (isActive) {
        void loadAdminOrders();
      }
    });

    return () => {
      isActive = false;
    };
  }, [loadAdminOrders]);

  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    const currentOrder = orders.find((order) => order._id === orderId);
    if (!currentOrder || currentOrder.status === nextStatus) return;

    setUpdatingId(orderId);
    setErrorMsg("");
    setSuccessMsg("");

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

      const updatedStatus = (payload.data?.status || nextStatus) as OrderStatus;

      setOrders((previous) =>
        previous.map((order) =>
          order._id === orderId ? { ...order, status: updatedStatus } : order,
        ),
      );

      setSuccessMsg(
        `Order ${currentOrder.orderNumber} updated to ${updatedStatus}.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not update order status.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const statusCounts = useMemo(() => {
    return {
      All: orders.length,
      Placed: orders.filter((order) => order.status === "Placed").length,
      Confirmed: orders.filter((order) => order.status === "Confirmed").length,
      Shipped: orders.filter((order) => order.status === "Shipped").length,
      Delivered: orders.filter((order) => order.status === "Delivered").length,
      Cancelled: orders.filter((order) => order.status === "Cancelled").length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "All" || order.status === statusFilter;

      if (!matchesStatus) return false;
      if (!query) return true;

      const customerName =
        order.shippingAddress?.fullName || order.user?.name || "";
      const customerEmail = order.user?.email || "";
      const itemNames = (order.items || [])
        .map((item) => item.productName)
        .join(" ");

      const searchableText = [
        order.orderNumber,
        customerName,
        customerEmail,
        order.paymentMethod,
        itemNames,
        order.shippingAddress?.phone,
        order.shippingAddress?.city,
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [orders, searchQuery, statusFilter]);

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((order) => order.status !== "Cancelled")
        .reduce((total, order) => total + (Number(order.totalAmount) || 0), 0),
    [orders],
  );

  if (loading) {
    return (
      <main className="admin-orders-page">
        <section className="admin-orders-loading">
          <LoadingSpinner label="Loading orders..." />
          <p>Preparing your order workspace</p>
        </section>
      </main>
    );
  }

  if (accessDenied) {
    return (
      <main className="admin-orders-page">
        <section className="admin-orders-state admin-orders-access">
          <div className="admin-orders-state-icon">
            <FiXCircle />
          </div>
          <p className="admin-orders-eyebrow">Restricted Area</p>
          <h1>Admin access required</h1>
          <p>
            Sign in with an administrator account to manage customer orders.
          </p>
          <Link
            href="/login?redirect=/admin/orders"
            className="admin-orders-primary-btn"
          >
            Go to Login
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-orders-page">
      <div className="admin-orders-shell">
        <header className="admin-orders-hero">
          <div className="admin-orders-hero-top">
            <BackButton href="/admin" label="Back to Admin Panel" />
            <button
              type="button"
              className="admin-orders-refresh"
              onClick={() => loadAdminOrders(true)}
              disabled={refreshing || updatingId !== null}
            >
              <FiRefreshCw className={refreshing ? "is-spinning" : ""} />
              <span>{refreshing ? "Refreshing..." : "Refresh orders"}</span>
            </button>
          </div>

          <div className="admin-orders-hero-content">
            <div>
              <p className="admin-orders-eyebrow">Store operations</p>
              <h1>
                Order <span>Management</span>
              </h1>
              <p className="admin-orders-description">
                Track customer purchases, review fulfillment details, and keep
                every order moving.
              </p>
            </div>

            <div className="admin-orders-hero-note">
              <span className="admin-orders-live-dot" />
              <span>Order overview</span>
              <strong>{orders.length} total orders</strong>
            </div>
          </div>
        </header>

        <section className="admin-orders-metrics" aria-label="Order summary">
          <article className="admin-orders-metric">
            <div className="admin-orders-metric-icon metric-total">
              <FiPackage />
            </div>
            <div>
              <span>Total orders</span>
              <strong>{statusCounts.All}</strong>
              <small>All customer purchases</small>
            </div>
          </article>

          <article className="admin-orders-metric">
            <div className="admin-orders-metric-icon metric-pending">
              <FiClock />
            </div>
            <div>
              <span>Awaiting action</span>
              <strong>{statusCounts.Placed + statusCounts.Confirmed}</strong>
              <small>Placed and confirmed</small>
            </div>
          </article>

          <article className="admin-orders-metric">
            <div className="admin-orders-metric-icon metric-shipped">
              <FiTruck />
            </div>
            <div>
              <span>In transit</span>
              <strong>{statusCounts.Shipped}</strong>
              <small>Shipped orders</small>
            </div>
          </article>

          <article className="admin-orders-metric">
            <div className="admin-orders-metric-icon metric-revenue">
              <FiCheckCircle />
            </div>
            <div>
              <span>Order value</span>
              <strong>{formatInr(totalRevenue)}</strong>
              <small>Excludes cancelled orders</small>
            </div>
          </article>
        </section>

        {errorMsg && (
          <div
            className="admin-orders-alert admin-orders-alert-error"
            role="alert"
          >
            <FiXCircle />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            className="admin-orders-alert admin-orders-alert-success"
            role="status"
          >
            <FiCheckCircle />
            <span>{successMsg}</span>
            <button
              type="button"
              onClick={() => setSuccessMsg("")}
              aria-label="Dismiss success message"
            >
              ×
            </button>
          </div>
        )}

        <section className="admin-orders-workspace">
          <div className="admin-orders-toolbar">
            <div>
              <p className="admin-orders-eyebrow">Order desk</p>
              <h2>Customer orders</h2>
              <p>Search, filter, and update order fulfillment.</p>
            </div>

            <label className="admin-orders-search">
              <FiSearch />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search order, customer, product..."
                aria-label="Search orders"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </label>
          </div>

          <div className="admin-orders-filter-wrap">
            <div
              className="admin-orders-filters"
              role="group"
              aria-label="Filter orders by status"
            >
              {FILTER_OPTIONS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`admin-orders-filter ${statusFilter === tab ? "active" : ""}`}
                  aria-pressed={statusFilter === tab}
                >
                  <span>{tab}</span>
                  <small>{statusCounts[tab]}</small>
                </button>
              ))}
            </div>
            <span className="admin-orders-result-count">
              Showing <strong>{filteredOrders.length}</strong> of{" "}
              {orders.length}
            </span>
          </div>

          {filteredOrders.length === 0 ? (
            <section className="admin-orders-empty">
              <div className="admin-orders-empty-icon">
                <FiPackage />
              </div>
              <h3>
                {orders.length === 0 ? "No orders yet" : "No matching orders"}
              </h3>
              <p>
                {orders.length === 0
                  ? "Customer orders will appear here once a purchase is placed."
                  : "Try another status filter or adjust your search."}
              </p>
              {(searchQuery || statusFilter !== "All") && (
                <button
                  type="button"
                  className="admin-orders-reset"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("All");
                  }}
                >
                  Clear filters
                </button>
              )}
            </section>
          ) : (
            <div className="admin-orders-list">
              {filteredOrders.map((order) => {
                const statusSlug = getStatusClass(order.status);
                const customerName =
                  order.shippingAddress?.fullName ||
                  order.user?.name ||
                  "Customer";
                const address = order.shippingAddress;

                return (
                  <article key={order._id} className="admin-order-card">
                    <div className="admin-order-card-content">
                      <div className="admin-order-items-column">
                        <div className="admin-order-card-head">
                          <div className="admin-order-identity">
                            <div>
                              <span className="admin-order-label">
                                Order desk
                              </span>
                              <h3>{order.orderNumber}</h3>
                              <p>
                                <FiCalendar />
                                <span>
                                  {formatDate(order.createdAt)}
                                  {formatTime(order.createdAt) && (
                                    <> · {formatTime(order.createdAt)}</>
                                  )}
                                </span>
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="admin-order-section-heading">
                          <span>Items ordered</span>
                          <small>
                            {order.items.length}{" "}
                            {order.items.length === 1 ? "item" : "items"}
                          </small>
                        </div>

                        <ul className="admin-order-items">
                          {order.items.map((item, index) => (
                            <li
                              key={
                                item.variantKey || `${item.product}-${index}`
                              }
                            >
                              {item.imageUrl ? (
                                <Image
                                  src={item.imageUrl}
                                  alt={item.productName}
                                  width={64}
                                  height={64}
                                  className="admin-order-item-image"
                                />
                              ) : (
                                <div className="admin-order-item-placeholder">
                                  <FiPackage />
                                </div>
                              )}

                              <div className="admin-order-item-info">
                                <strong>{item.productName}</strong>
                                <span>
                                  {[item.color, item.size]
                                    .filter(Boolean)
                                    .join(" · ") || "Standard variant"}
                                </span>
                                <small>Qty: {item.quantity}</small>
                                <strong className="admin-order-item-price">
                                  {formatInr(item.price * item.quantity)}
                                </strong>
                              </div>
                            </li>
                          ))}
                        </ul>

                        <footer className="admin-order-card-footer">
                          <div className="admin-order-total-breakdown">
                            <span>
                              Subtotal{" "}
                              <strong>{formatInr(order.subtotal)}</strong>
                            </span>
                            <span>
                              Delivery{" "}
                              <strong>
                                {order.deliveryFee === 0
                                  ? "Free"
                                  : formatInr(order.deliveryFee)}
                              </strong>
                            </span>
                          </div>
                        </footer>
                      </div>

                      <aside className="admin-order-details-column">
                        <div className="admin-order-status-area">
                          <span
                            className={`admin-status-pill admin-status-pill--${statusSlug}`}
                          >
                            <span />
                            {order.status}
                          </span>
                          <label className="admin-order-status-control">
                            <span>Update status</span>
                            <select
                              aria-label={`Change status for order ${order.orderNumber}`}
                              value={order.status}
                              disabled={updatingId === order._id}
                              onChange={(event) =>
                                handleStatusChange(
                                  order._id,
                                  event.target.value as OrderStatus,
                                )
                              }
                            >
                              {STATUS_OPTIONS.map((statusOption) => (
                                <option key={statusOption} value={statusOption}>
                                  {statusOption}
                                </option>
                              ))}
                            </select>
                          </label>
                          {updatingId === order._id && (
                            <small className="admin-order-updating">
                              Saving status...
                            </small>
                          )}
                        </div>

                        <div className="admin-order-detail-block">
                          <span className="admin-order-label">Customer</span>
                          <strong>{customerName}</strong>
                          <small>
                            {[order.user?.email, address?.phone]
                              .filter(Boolean)
                              .join(" · ") || "Contact unavailable"}
                          </small>
                        </div>

                        <div className="admin-order-detail-block">
                          <span className="admin-order-label">
                            Shipping address
                          </span>
                          <p>
                            {address?.addressLine1}
                            {address?.addressLine2
                              ? `, ${address.addressLine2}`
                              : ""}
                            , {address?.city}, {address?.state}{" "}
                            {address?.postalCode}
                            {address?.country
                              ? `, ${address.country}`
                              : ", India"}
                          </p>
                        </div>

                        <div className="admin-order-detail-block">
                          <span className="admin-order-label">
                            Payment method
                          </span>
                          <strong>
                            {getPaymentLabel(order.paymentMethod)}
                          </strong>
                        </div>

                        <div className="admin-order-total">
                          <span>Total amount</span>
                          <strong>{formatInr(order.totalAmount)}</strong>
                        </div>
                      </aside>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <div className="admin-orders-bottom-link">
          <Link href="/admin">
            <FiArrowLeft />
            Return to admin dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
