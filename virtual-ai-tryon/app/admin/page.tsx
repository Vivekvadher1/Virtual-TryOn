"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminOverviewSection from "@/components/admin/AdminOverviewSection";
import AdminUsersSection from "@/components/admin/AdminUsersSection";
import {
  AuthUser,
  fetchCurrentUser,
  getAuthHeaders,
  getStoredUser,
} from "@/utils/auth";
import { AdminStatsData, AdminUserRow, ProductItem } from "@/types/admin";
import AdminNavbar, { AdminSectionTab } from "@/components/layout/AdminNavbar";
import AdminProductsSection from "@/components/admin/AdminProductSection";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import BackButton from "@/components/ui/BackButton";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

/**
- Slim Admin Dashboard container:
- - Guards access so only `admin` accounts can view the console
- - Loads stats, products, and users from the backend
- - Delegates UI rendering to modular section components
 */
export default function AdminPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<AdminSectionTab>("overview");
  const [adminUser, setAdminUser] = useState<AuthUser | null>(() =>
    getStoredUser(),
  );
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [stats, setStats] = useState<AdminStatsData | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const fetchStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/stats`, {
        headers: getAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.data) {
        throw new Error(json?.message || "Failed to load admin stats.");
      }
      setStats({
        totalProducts: Number(json.data.totalProducts ?? 0),
        totalUsers: Number(json.data.totalUsers ?? 0),
        adminUsers: Number(json.data.adminUsers ?? 0),
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Error loading admin stats.",
      );
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/products?sort=newest`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(json?.data)) {
        throw new Error(json?.message || "Failed to load products.");
      }
      setProducts(json.data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Error loading products.",
      );
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/users`, {
        headers: getAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(json?.data)) {
        throw new Error(json?.message || "Failed to load users.");
      }
      setUsers(json.data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error loading users.");
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchStats(), fetchProducts(), fetchUsers()]);
  }, [fetchStats, fetchProducts, fetchUsers]);

  useEffect(() => {
    let active = true;

    async function initAdmin() {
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
      await refreshAll();
    }

    initAdmin();
    return () => {
      active = false;
    };
  }, [router, refreshAll]);

  function handleTabSwitch(tab: AdminSectionTab) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setActiveTab(tab);
  }

  if (checkingAccess) {
    return (
      <main className="admin-page">
        <div className="admin-status-card">
          <LoadingSpinner label="Verifying admin session..." />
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
            Signed in as <strong>{adminUser?.email}</strong> ({adminUser?.role}
            ).
          </p>
          <div className="admin-form-actions">
            <BackButton href="/explore" label="Back to Explore" />
            <Link href="/login" className="admin-primary-btn">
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
        onTabChange={handleTabSwitch}
        adminUser={adminUser}
      />

      <main className="admin-page">
        <section className="admin-hero">
          <div>
            <p className="admin-eyebrow">Virtual Try-On Control Center</p>
            <h1 className="admin-heading">Admin Dashboard</h1>
            <p className="admin-subtext">
              Signed in as <strong>{adminUser?.name}</strong> (
              {adminUser?.email})
            </p>
          </div>

          <div className="admin-hero-actions">
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setSuccessMsg(null);
                refreshAll();
              }}
              disabled={loadingStats || loadingProducts || loadingUsers}
              className="admin-secondary-btn"
            >
              Refresh Data
            </button>
            <Link href="/admin/orders" className="admin-secondary-btn">
              Manage Orders
            </Link>
            <button
              type="button"
              onClick={() => handleTabSwitch("products")}
              className="admin-primary-btn"
            >
              + New Product
            </button>
          </div>
        </section>

        {errorMsg && (
          <div role="alert" className="admin-banner-error">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div role="status" className="admin-banner-success">
            {successMsg}
          </div>
        )}

        {activeTab === "overview" && (
          <AdminOverviewSection
            stats={stats}
            loadingStats={loadingStats}
            productsCount={products.length}
            usersCount={users.length}
            onNavigateTab={handleTabSwitch}
          />
        )}

        {activeTab === "products" && (
          <AdminProductsSection
            apiBaseUrl={API_BASE_URL}
            products={products}
            loadingProducts={loadingProducts}
            onRefreshData={refreshAll}
            onError={setErrorMsg}
            onSuccess={setSuccessMsg}
          />
        )}

        {activeTab === "users" && (
          <AdminUsersSection
            apiBaseUrl={API_BASE_URL}
            users={users}
            loadingUsers={loadingUsers}
            currentAdminId={adminUser?.id}
            onRefreshData={refreshAll}
            onError={setErrorMsg}
            onSuccess={setSuccessMsg}
          />
        )}
      </main>
    </>
  );
}