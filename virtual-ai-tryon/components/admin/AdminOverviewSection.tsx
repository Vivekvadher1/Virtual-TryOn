"use client";

import { AdminStatsData } from "@/types/admin";
import { AdminSectionTab } from "../layout/AdminNavbar";
import LoadingSpinner from "../ui/LoadingSpinner";

interface AdminOverviewSectionProps {
  stats: AdminStatsData | null;
  loadingStats: boolean;
  productsCount: number;
  usersCount: number;
  onNavigateTab: (tab: AdminSectionTab) => void;
}

export default function AdminOverviewSection({
  stats,
  loadingStats,
  productsCount,
  usersCount,
  onNavigateTab,
}: AdminOverviewSectionProps) {
  const metrics = [
    {
      label: "Total Products",
      value: stats?.totalProducts ?? 0,
      note: `${productsCount} currently loaded`,
      icon: "◇",
      tone: "sage",
    },
    {
      label: "Registered Users",
      value: stats?.totalUsers ?? 0,
      note: `${usersCount} accounts currently loaded`,
      icon: "◎",
      tone: "burgundy",
    },
    {
      label: "Admin Accounts",
      value: stats?.adminUsers ?? 0,
      note: "Privileged accounts",
      icon: "✳",
      tone: "cream",
    },
  ];

  return (
    <div className="admin-overview">
      <section className="admin-stats-grid" aria-label="Overview metrics">
        {metrics.map((metric) => (
          <article
            className={`admin-stat-card admin-stat-card--${metric.tone}`}
            key={metric.label}
          >
            <div className="admin-stat-topline">
              <span className="admin-stat-label">{metric.label}</span>
              <span className="admin-stat-icon" aria-hidden="true">
                {metric.icon}
              </span>
            </div>

            <div className="admin-stat-value">
              {loadingStats ? (
                <LoadingSpinner
                  label={`Loading ${metric.label.toLowerCase()}...`}
                />
              ) : (
                metric.value.toLocaleString("en-IN")
              )}
            </div>

            <p className="admin-stat-note">{metric.note}</p>
          </article>
        ))}
      </section>

      <section className="admin-panel admin-quick-panel">
        <div className="admin-quick-copy">
          <p className="admin-eyebrow">Store operations</p>
          <h2 className="admin-panel-title">Keep your store in motion.</h2>
          <p className="admin-panel-desc">
            Manage your clothing catalog and customer access without leaving
            your dashboard.
          </p>
        </div>

        <div className="admin-quick-actions">
          <button
            type="button"
            onClick={() => onNavigateTab("products")}
            className="admin-primary-btn"
          >
            Manage Products
            <span className="admin-action-count">{productsCount}</span>
            <span aria-hidden="true">↗</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("users")}
            className="admin-secondary-btn"
          >
            Manage Users
            <span className="admin-action-count">{usersCount}</span>
            <span aria-hidden="true">↗</span>
          </button>
        </div>
      </section>

      <section className="admin-overview-note">
        <span className="admin-overview-note-mark" aria-hidden="true">
          ✦
        </span>
        <div>
          <h3>One workspace. Your entire store.</h3>
          <p>
            Product updates, stock changes and account permissions are managed
            from the sections above.
          </p>
        </div>
      </section>
    </div>
  );
}
