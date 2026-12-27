"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiCornerUpLeft, FiLock, FiShield } from "react-icons/fi";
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
import { gsap, useGSAP } from "@/lib/gsap";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

function OrbitalShieldBadge() {
  return (
    <div className="admin-orbital-badge" aria-hidden="true">
      <div className="admin-orbital-ring admin-orbital-ring--outer">
        <span className="admin-orbital-node admin-orbital-node--outer-a" />
        <span className="admin-orbital-node admin-orbital-node--outer-b" />
      </div>

      <div className="admin-orbital-ring admin-orbital-ring--inner">
        <span className="admin-orbital-node admin-orbital-node--inner-top" />
        <span className="admin-orbital-node admin-orbital-node--inner-right" />
        <span className="admin-orbital-node admin-orbital-node--inner-bottom" />
        <span className="admin-orbital-node admin-orbital-node--inner-left" />
      </div>

      <div className="admin-orbital-core">
        <FiShield className="admin-orbital-shield" />
        <FiLock className="admin-orbital-lock" />
      </div>
    </div>
  );
}

export default function AdminPage() {
  const router = useRouter();

  const pageRef = useRef<HTMLElement>(null);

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

  // Verify admin access.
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

  // GSAP animations for access-denied orbital shield (badge stays static).
  useGSAP(
    () => {
      const page = pageRef.current;
      if (!page || checkingAccess || !accessDenied) return;

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (reduceMotion) return;

      const card = page.querySelector(".admin-shield-card");
      const outerRing = page.querySelector(".admin-orbital-ring--outer");
      const innerRing = page.querySelector(".admin-orbital-ring--inner");

      if (card) {
        gsap.fromTo(
          card,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: "power3.out",
            clearProps: "transform",
          },
        );
      }

      if (outerRing) {
        gsap.to(outerRing, {
          rotation: 360,
          duration: 24,
          repeat: -1,
          ease: "none",
        });
      }

      if (innerRing) {
        gsap.to(innerRing, {
          rotation: -360,
          duration: 16,
          repeat: -1,
          ease: "none",
        });
      }
    },
    {
      scope: pageRef,
      dependencies: [checkingAccess, accessDenied],
      revertOnUpdate: true,
    },
  );

  // GSAP animations for main admin dashboard.
  useGSAP(
    () => {
      const page = pageRef.current;

      if (!page || checkingAccess || accessDenied) return;

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (reduceMotion) return;

      const hero = page.querySelector(".admin-hero");
      const revealElements = page.querySelectorAll("[data-admin-reveal]");

      if (hero) {
        gsap.fromTo(
          hero,
          {
            opacity: 0,
            y: 22,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: "power3.out",
            clearProps: "opacity,transform",
          },
        );
      }

      if (revealElements.length > 0) {
        gsap.fromTo(
          revealElements,
          {
            opacity: 0,
            y: 18,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.09,
            delay: 0.12,
            ease: "power2.out",
            clearProps: "opacity,transform",
          },
        );
      }
    },
    {
      scope: pageRef,
      dependencies: [activeTab, checkingAccess, accessDenied],
      revertOnUpdate: true,
    },
  );

  function handleTabSwitch(tab: AdminSectionTab) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setActiveTab(tab);
  }

  // Access verification state.
  if (checkingAccess) {
    return (
      <main className="admin-page admin-page--state">
        <div className="admin-status-card">
          <LoadingSpinner label="Verifying admin session..." />
        </div>
      </main>
    );
  }

  // Access denied state — Orbital Shield Card.
  if (accessDenied) {
    return (
      <main className="admin-page admin-page--denied" ref={pageRef}>
        <section
          className="admin-shield-card"
          aria-labelledby="admin-denied-heading"
        >
          <OrbitalShieldBadge />

          <span className="admin-shield-pill">Restricted Area</span>

          <h1 id="admin-denied-heading" className="admin-shield-title">
            Admin access required
          </h1>

          <p className="admin-shield-session">
            Signed in as <strong>{adminUser?.email}</strong> ({adminUser?.role}
            ).
          </p>

          <div className="admin-shield-actions">
            <BackButton href="/explore" label="Back to Explore" />

            <Link href="/login" className="admin-shield-switch-btn">
              <span>Switch Account</span>
              <FiCornerUpLeft aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    );
  }

  // Admin dashboard.
  return (
    <>
      <AdminNavbar
        activeTab={activeTab}
        onTabChange={handleTabSwitch}
        adminUser={adminUser}
      />

      <main className="admin-page" ref={pageRef}>
        <section className="admin-hero">
          <div className="admin-hero-copy">
            <p className="admin-eyebrow">Virtual Try-On Control Center</p>

            <h1 className="admin-heading">Admin Dashboard</h1>

            <p className="admin-subtext">
              Welcome back, <strong>{adminUser?.name}</strong>. Manage your
              store, products and customer accounts from one place.
            </p>

            <span className="admin-session-label">
              <span className="admin-session-dot" />
              Signed in as {adminUser?.email}
            </span>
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
              {loadingStats || loadingProducts || loadingUsers
                ? "Refreshing..."
                : "Refresh Data"}
            </button>

            <Link href="/admin/orders" className="admin-secondary-btn">
              Manage Orders
              <span aria-hidden="true">↗</span>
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
          <div role="alert" className="admin-banner-error" data-admin-reveal>
            <span aria-hidden="true">!</span>
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div role="status" className="admin-banner-success" data-admin-reveal>
            <span aria-hidden="true">✓</span>
            {successMsg}
          </div>
        )}

        <div className="admin-content" key={activeTab}>
          {activeTab === "overview" && (
            <div data-admin-reveal>
              <AdminOverviewSection
                stats={stats}
                loadingStats={loadingStats}
                productsCount={products.length}
                usersCount={users.length}
                onNavigateTab={handleTabSwitch}
              />
            </div>
          )}

          {activeTab === "products" && (
            <div data-admin-reveal>
              <AdminProductsSection
                apiBaseUrl={API_BASE_URL}
                products={products}
                loadingProducts={loadingProducts}
                onRefreshData={refreshAll}
                onError={setErrorMsg}
                onSuccess={setSuccessMsg}
              />
            </div>
          )}

          {activeTab === "users" && (
            <div data-admin-reveal>
              <AdminUsersSection
                apiBaseUrl={API_BASE_URL}
                users={users}
                loadingUsers={loadingUsers}
                currentAdminId={adminUser?.id}
                onRefreshData={refreshAll}
                onError={setErrorMsg}
                onSuccess={setSuccessMsg}
              />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
