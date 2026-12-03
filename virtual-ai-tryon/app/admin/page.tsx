"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AuthUser,
  fetchCurrentUser,
  getAuthHeaders,
  getStoredUser,
} from "@/utils/auth";
import AdminNavbar, { AdminSectionTab } from "@/components/layout/AdminNavbar";

interface AdminStatsData {
  totalProducts: number;
  totalUsers: number;
  adminUsers: number;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

/**
 * Starter Admin Dashboard page to verify:
 * 1. Role guard (only `admin` users can stay; others are redirected or blocked)
 * 2. Dedicated `AdminNavbar` tab switching (`overview`, `products`, `users`)
 * 3. Live connectivity to `GET /api/admin/stats` and key route links
 */
export default function AdminPage() {
  const router = useRouter();

  // Active section selected from AdminNavbar
  const [activeTab, setActiveTab] = useState<AdminSectionTab>("overview");

  // Auth & access control state
  const [adminUser, setAdminUser] = useState<AuthUser | null>(() =>
    getStoredUser(),
  );
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  // Stats fetch state for link/API check
  const [stats, setStats] = useState<AdminStatsData | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  /**
   * Fetches summary counts from GET /api/admin/stats using the stored JWT.
   */
  const loadAdminStats = useCallback(async () => {
    setLoadingStats(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/stats`, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.data) {
        throw new Error(data?.message || `Failed to load stats (${res.status})`);
      }

      setStats({
        totalProducts: Number(data.data.totalProducts ?? 0),
        totalUsers: Number(data.data.totalUsers ?? 0),
        adminUsers: Number(data.data.adminUsers ?? 0),
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not fetch admin stats.",
      );
    } finally {
      setLoadingStats(false);
    }
  }, []);

  // Verify user session and `admin` role on load
  useEffect(() => {
    let active = true;

    async function verifyAdmin() {
      setCheckingAccess(true);
      const user = await fetchCurrentUser();
      if (!active) return;

      if (!user) {
        router.replace("/login?redirect=/admin");
        return;
      }

      setAdminUser(user);

      if (user.role !== "admin") {
        setAccessDenied(true);
        setCheckingAccess(false);
        return;
      }

      setAccessDenied(false);
      setCheckingAccess(false);
      loadAdminStats();
    }

    verifyAdmin();

    return () => {
      active = false;
    };
  }, [router, loadAdminStats]);

  if (checkingAccess) {
    return (
      <main className="admin-page">
        <div className="admin-status-card">
          <p className="admin-subtext">Verifying admin access...</p>
        </div>
      </main>
    );
  }

  if (accessDenied) {
    return (
      <main className="admin-page">
        <div className="admin-status-card">
          <p className="admin-eyebrow">Restricted Area</p>
          <h1 className="admin-heading">Admin access required</h1>
          <p className="admin-subtext">
            Your account does not have the <strong>admin</strong> role.
          </p>
          <div className="admin-links-row" style={{ marginTop: "18px" }}>
            <Link href="/explore" className="admin-test-link">
              Go to Explore
            </Link>
            <Link href="/login" className="admin-action-btn">
              Switch Account
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <>
      <AdminNavbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        adminUser={adminUser}
      />

      <main className="admin-page">
        {/* Top header with quick stats refresh */}
        <section className="admin-hero">
          <div>
            <p className="admin-eyebrow">Admin Link &amp; Route Check</p>
            <h1 className="admin-heading">
              Welcome, {adminUser?.name || "Admin"}
            </h1>
            <p className="admin-subtext">
              Active tab: <strong>{activeTab}</strong> • Signed in as{" "}
              {adminUser?.email}
            </p>
          </div>

          <button
            type="button"
            onClick={loadAdminStats}
            disabled={loadingStats}
            className="admin-refresh-btn"
          >
            {loadingStats ? "Checking..." : "Refresh Stats"}
          </button>
        </section>

        {errorMsg && (
          <div role="alert" className="admin-error-box">
            {errorMsg}
          </div>
        )}

        {/* Quick stats preview */}
        {activeTab === "overview" && (
          <section className="admin-stats-grid" aria-label="Store metrics">
            <div className="admin-stat-card">
              <p className="admin-stat-label">Total Products</p>
              <p className="admin-stat-value">
                {stats ? stats.totalProducts : "—"}
              </p>
            </div>
            <div className="admin-stat-card">
              <p className="admin-stat-label">Total Users</p>
              <p className="admin-stat-value">
                {stats ? stats.totalUsers : "—"}
              </p>
            </div>
            <div className="admin-stat-card">
              <p className="admin-stat-label">Admin Accounts</p>
              <p className="admin-stat-value">
                {stats ? stats.adminUsers : "—"}
              </p>
            </div>
          </section>
        )}

        {/* Navigation & route verification links */}
        <section className="admin-section-panel">
          <h2 className="admin-panel-title">Navigation &amp; Route Links</h2>
          <p className="admin-panel-desc">
            Click through these routes and tabs to confirm navigation works cleanly
            before we add full product and user management tables/forms.
          </p>

          <div className="admin-links-row">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className="admin-test-link"
            >
              Tab: Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("products")}
              className="admin-test-link"
            >
              Tab: Products
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className="admin-test-link"
            >
              Tab: Users
            </button>
            <Link href="/" className="admin-test-link">
              Route: / (Home)
            </Link>
            <Link href="/explore" className="admin-test-link">
              Route: /explore
            </Link>
            <Link href="/wishlist" className="admin-test-link">
              Route: /wishlist
            </Link>
            <Link href="/login" className="admin-test-link">
              Route: /login
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}