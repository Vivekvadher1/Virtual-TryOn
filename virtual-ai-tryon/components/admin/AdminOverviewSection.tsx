"use client";

import { AdminStatsData } from "@/types/admin";
import { AdminSectionTab } from "../layout/AdminNavbar";

interface AdminOverviewSectionProps {
  stats: AdminStatsData | null;
  loadingStats: boolean;
  productsCount: number;
  usersCount: number;
  onNavigateTab: (tab: AdminSectionTab) => void;
}

/**
 * Renders the Overview tab with store metrics and quick navigation buttons.
 */
export default function AdminOverviewSection({
  stats,
  loadingStats,
  productsCount,
  usersCount,
  onNavigateTab,
}: AdminOverviewSectionProps) {
  return (
    <>
      <section className="admin-stats-grid" aria-label="Overview metrics">
        <div className="admin-stat-card">
          <p className="admin-stat-label">Total Products</p>
          <p className="admin-stat-value">
            {loadingStats ? "..." : (stats?.totalProducts ?? 0)}
          </p>
        </div>

        <div className="admin-stat-card">
          <p className="admin-stat-label">Registered Users</p>
          <p className="admin-stat-value">
            {loadingStats ? "..." : (stats?.totalUsers ?? 0)}
          </p>
        </div>

        <div className="admin-stat-card">
          <p className="admin-stat-label">Admin Accounts</p>
          <p className="admin-stat-value">
            {loadingStats ? "..." : (stats?.adminUsers ?? 0)}
          </p>
        </div>
      </section>

      <section className="admin-panel">
        <h2 className="admin-panel-title">Quick Management</h2>
        <p className="admin-panel-desc">
          Jump directly into product catalog CRUD or user role management.
        </p>
        <div className="admin-form-actions">
          <button
            type="button"
            onClick={() => onNavigateTab("products")}
            className="admin-primary-btn"
          >
            Manage Products ({productsCount})
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("users")}
            className="admin-secondary-btn"
          >
            Manage Users ({usersCount})
          </button>
        </div>
      </section>
    </>
  );
}
