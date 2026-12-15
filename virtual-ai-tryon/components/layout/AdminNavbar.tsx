"use client";

import { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthUser, logoutUser } from "@/utils/auth";
import { gsap, useGSAP } from "@/lib/gsap";

export type AdminSectionTab = "overview" | "products" | "users";

interface AdminNavbarProps {
  activeTab: AdminSectionTab;
  onTabChange: (tab: AdminSectionTab) => void;
  adminUser?: AuthUser | null;
}

const adminTabs: { id: AdminSectionTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "products", label: "Products" },
  { id: "users", label: "Users" },
];

export default function AdminNavbar({
  activeTab,
  onTabChange,
  adminUser,
}: AdminNavbarProps) {
  const router = useRouter();
  const navbarRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const motion = gsap.matchMedia();

      motion.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          [".admin-brand-group", ".admin-nav-tabs", ".admin-nav-actions"],
          {
            opacity: 0,
            y: -12,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.12,
            ease: "power3.out",
            clearProps: "all",
          },
        );
      });

      return () => motion.revert();
    },
    { scope: navbarRef },
  );

  function handleAdminLogout() {
    logoutUser();
    router.push("/login");
    router.refresh();
  }

  return (
    <header
      ref={navbarRef}
      className="admin-navbar"
      aria-label="Admin navigation"
    >
      <div className="admin-brand-group">
        <Link
          href="/admin"
          className="admin-logo"
          aria-label="Virtual AI Admin"
        >
          VIRTUAL<span>AI</span>
        </Link>

        <span className="admin-role-badge">
          <span className="admin-role-indicator" />
          {adminUser?.role === "admin" ? "Admin" : "Console"}
        </span>
      </div>

      <nav className="admin-nav-tabs" aria-label="Admin sections">
        {adminTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`admin-tab-btn ${activeTab === tab.id ? "active" : ""}`}
            aria-pressed={activeTab === tab.id}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="admin-nav-actions">
        <Link href="/explore" className="admin-store-link">
          <span className="admin-store-indicator" />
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
    </header>
  );
}
