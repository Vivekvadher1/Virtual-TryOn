"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthUser, logoutUser } from "@/utils/auth";

export type AdminSectionTab = "overview" | "products" | "users";

interface AdminNavbarProps {
  activeTab: AdminSectionTab;
  onTabChange: (tab: AdminSectionTab) => void;
  adminUser?: AuthUser | null;
}

/**
 * Dedicated navigation bar for the Admin Dashboard (`/admin`).
 * Switches between Overview, Products, and Users views and provides Storefront / Logout actions.
 */
export default function AdminNavbar({
  activeTab,
  onTabChange,
  adminUser,
}: AdminNavbarProps) {
  const router = useRouter();

  /**
   * Signs out of the admin account and redirects to /login.
   */
  function handleAdminLogout() {
    logoutUser();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="admin-navbar" aria-label="Admin navigation">
      <div className="admin-brand-group">
        <Link href="/admin" className="admin-logo">
          VIRTUAL<span>AI</span>
        </Link>
        <span className="admin-role-badge">
          {adminUser?.role === "admin" ? "Admin" : "Console"}
        </span>
      </div>

      {/* Dashboard view switcher tabs */}
      <nav className="admin-nav-tabs" aria-label="Admin sections">
        <button
          type="button"
          onClick={() => onTabChange("overview")}
          className={`admin-tab-btn ${activeTab === "overview" ? "active" : ""}`}
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => onTabChange("products")}
          className={`admin-tab-btn ${activeTab === "products" ? "active" : ""}`}
        >
          Products
        </button>
        <button
          type="button"
          onClick={() => onTabChange("users")}
          className={`admin-tab-btn ${activeTab === "users" ? "active" : ""}`}
        >
          Users
        </button>
      </nav>

      <div className="admin-nav-actions">
        <Link href="/explore" className="admin-store-link">
          Storefront
        </Link>
        <button
          type="button"
          onClick={handleAdminLogout}
          className="admin-logout-btn"
        >
          Sign Out
        </button>
      </div>
    </header>
  );
}
