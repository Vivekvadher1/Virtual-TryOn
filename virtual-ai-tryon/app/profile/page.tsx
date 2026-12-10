"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  AuthUser,
  fetchCurrentUser,
  getAuthHeaders,
  getAuthToken,
  getStoredUser,
  logoutUser,
  setAuthSession,
} from "@/utils/auth";
import { readWishlist } from "@/utils/wishlist";
import { useCart } from "@/context/CartContext";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import BackButton from "@/components/ui/BackButton";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

// Formats an ISO date string into a readable Indian membership date
function formatMemberDate(isoDate?: string): string {
  if (!isoDate) return "Member";
  try {
    return new Date(isoDate).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "Member";
  }
}

// Renders the signed-in user's profile details, account stats, and name editor
export default function ProfilePage() {
  const router = useRouter();
  const { totalItems: cartCount } = useCart();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [wishlistCount, setWishlistCount] = useState(0);
  const [orderCount, setOrderCount] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Hydrates user profile, wishlist count, and total order count on mount
  useEffect(() => {
    // Loads fresh user details and order summary from the backend
    async function initProfile() {
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }

      const cached = getStoredUser();
      if (cached) {
        setUser(cached);
        setNameInput(cached.name || "");
      }

      setWishlistCount(readWishlist().length);

      try {
        const freshUser = await fetchCurrentUser();
        if (freshUser) {
          setUser(freshUser);
          setNameInput(freshUser.name || "");
        }

        const ordersRes = await fetch(`${API_BASE}/api/orders`, {
          method: "GET",
          headers: getAuthHeaders(),
        });
        if (ordersRes.ok) {
          const ordersPayload = await ordersRes.json();
          if (Array.isArray(ordersPayload.data)) {
            setOrderCount(ordersPayload.data.length);
          }
        }
      } catch {
        // Keep cached user profile if network refresh fails
      } finally {
        setLoading(false);
      }
    }

    initProfile();
  }, []);

  // Saves updated display name to MongoDB and refreshes local auth session
  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMsg(null);

    const trimmedName = nameInput.trim();
    if (trimmedName.length < 2) {
      setStatusMsg({
        type: "error",
        text: "Please enter a name with at least 2 characters.",
      });
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setStatusMsg({
        type: "error",
        text: "Your session expired. Please sign in again.",
      });
      return;
    }

    setSaving(true);

    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        method: "PATCH",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ name: trimmedName }),
      });

      const payload = await res.json();
      if (!res.ok || !payload.success || !payload.data?.user) {
        throw new Error(payload.message || "Unable to update profile.");
      }

      setAuthSession(token, payload.data.user);
      setUser(payload.data.user);
      setNameInput(payload.data.user.name);
      setStatusMsg({ type: "success", text: "Profile updated." });
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save changes.",
      });
    } finally {
      setSaving(false);
    }
  }

  // Signs out the current user and redirects to the login screen
  function handleSignOut() {
    logoutUser();
    router.push("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="profile-page">
        <section className="profile-state-card">
          <LoadingSpinner label="Loading your profile..." />
        </section>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="profile-page">
        <section className="profile-state-card">
          <h1>Sign In to View Profile</h1>
          <p>Access your account details, order history, and saved items.</p>
          <Link href="/login" className="profile-primary-btn">
            Login / Sign Up
          </Link>
        </section>
      </main>
    );
  }

  const avatarInitial = (user.name?.trim()[0] || "U").toUpperCase();

  return (
    <main className="profile-page">
      <div className="profile-header">
        <div>
          <BackButton href="/explore" label="Back to Explore" />
          <h1>My Profile</h1>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="profile-signout-btn"
        >
          Sign Out
        </button>
      </div>

      <section className="profile-grid">
        <aside className="profile-overview-card">
          <div className="profile-avatar">{avatarInitial}</div>
          <h2>{user.name}</h2>
          <p className="profile-email">{user.email}</p>

          <div className="profile-badges">
            <span className="profile-role-badge">
              {user.role === "admin" ? "Admin Account" : "Customer"}
            </span>
            <span className="profile-date-badge">
              Joined {formatMemberDate(user.createdAt)}
            </span>
          </div>

          <div className="profile-stats-row">
            <Link href="/orders" className="profile-stat-box">
              <strong>{orderCount ?? "—"}</strong>
              <span>Orders</span>
            </Link>

            <Link href="/wishlist" className="profile-stat-box">
              <strong>{wishlistCount}</strong>
              <span>Wishlist</span>
            </Link>

            <Link href="/cart" className="profile-stat-box">
              <strong>{cartCount}</strong>
              <span>In Cart</span>
            </Link>
          </div>
        </aside>

        <div className="profile-details-card">
          <h2>Account Details</h2>

          {statusMsg && (
            <div
              className={`profile-alert ${
                statusMsg.type === "success"
                  ? "profile-alert--success"
                  : "profile-alert--error"
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="profile-form">
            <label className="profile-field">
              <span>Full Name</span>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Your full name"
                required
              />
            </label>

            <label className="profile-field">
              <span>Email Address</span>
              <input type="email" value={user.email} disabled />
            </label>

            <button
              type="submit"
              className="profile-save-btn"
              disabled={saving || nameInput.trim() === user.name}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>

          <div className="profile-quick-links">
            <h3>Quick Shortcuts</h3>
            <div className="profile-links-grid">
              <Link href="/order" className="profile-shortcut-card">
                <strong>My Orders</strong>
                <span>Track active and past purchases</span>
              </Link>

              <Link href="/wishlist" className="profile-shortcut-card">
                <strong>Saved Wishlist</strong>
                <span>View items saved for later</span>
              </Link>

              <Link href="/explore/try-on" className="profile-shortcut-card">
                <strong>Virtual Try-On</strong>
                <span>Preview outfits before buying</span>
              </Link>

              {user.role === "admin" && (
                <Link href="/admin" className="profile-shortcut-card">
                  <strong>Admin Dashboard</strong>
                  <span>Manage catalog and orders</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
