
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

const NAV_ITEMS: {
  id: AdminSectionTab;
  number: string;
  label: string;
}[] = [
  { id: "overview", number: "01", label: "Overview" },
  { id: "products", number: "02", label: "Products" },
  { id: "users", number: "03", label: "Users" },
];

export default function AdminNavbar({
  activeTab,
  onTabChange,
  adminUser,
}: AdminNavbarProps) {
  const router = useRouter();

  function handleAdminLogout() {
    logoutUser();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="admin-navbar" aria-label="Admin navigation">
      <div className="admin-navbar-top">
        <div className="admin-brand-group">
          <Link
            href="/admin"
            className="admin-brand-link"
            aria-label="Virtual AI Admin home"
          >
            <span className="admin-brand-mark" aria-hidden="true">
              V
            </span>

            <span className="admin-brand-copy">
              <span className="admin-brand-name">
                Virtual <span>AI</span>
              </span>

              <span className="admin-brand-caption">
                Administration Console
              </span>
            </span>
          </Link>

          <span className="admin-role-badge">
            <span className="admin-role-indicator" aria-hidden="true" />
            {adminUser?.role === "admin" ? "Admin" : "Console"}
          </span>
        </div>

        {/* Decorative geometric motif */}
        <div className="admin-brand-art" aria-hidden="true">
          <span className="admin-art-circle" />
          <span className="admin-art-square" />
          <span className="admin-art-ring" />
          <span className="admin-art-dot" />
        </div>
      </div>

      <div className="admin-navbar-bottom">
        <div className="admin-workspace">
          <span className="admin-workspace-label">Management</span>

          <nav className="admin-nav-tabs" aria-label="Admin sections">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`admin-tab-btn ${
                  activeTab === item.id ? "active" : ""
                }`}
                aria-current={activeTab === item.id ? "page" : undefined}
              >
                <span className="admin-tab-number">{item.number}</span>
                <span className="admin-tab-label">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="admin-nav-actions">
          <Link href="/explore" className="admin-store-link">
            <span aria-hidden="true">↗</span>
            Storefront
          </Link>

          <button
            type="button"
            onClick={handleAdminLogout}
            className="admin-logout-btn"
          >
            Sign Out
            <span aria-hidden="true">↗</span>
          </button>
        </div>
      </div>
    </header>
  );
}
