"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FiArrowUpRight,
  FiBox,
  FiHeart,
  FiShoppingBag,
  FiUser,
  FiLogOut,
  FiCheck,
  FiShield,
  FiCamera,
  FiLock,
  FiRotateCcw,
} from "react-icons/fi";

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
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/ui/Reveal";
import { Button } from "@/components/ui/button";

import { gsap, useGSAP } from "@/lib/gsap";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

function formatMemberDate(isoDate?: string): string {
  if (!isoDate) return "Member";

  try {
    const date = new Date(isoDate);

    if (Number.isNaN(date.getTime())) return "Member";

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "Member";
  }
}

export default function ProfilePage() {
  const router = useRouter();
  const pageRef = useRef<HTMLElement>(null);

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

  useEffect(() => {
    let isActive = true;

    async function initProfile() {
      await Promise.resolve();

      if (!isActive) return;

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

        if (!isActive) return;

        if (freshUser) {
          setUser(freshUser);
          setNameInput(freshUser.name || "");
        }

        const ordersRes = await fetch(`${API_BASE}/api/orders`, {
          method: "GET",
          headers: getAuthHeaders(),
        });

        if (!isActive) return;

        if (ordersRes.ok) {
          const ordersPayload = await ordersRes.json();

          if (Array.isArray(ordersPayload.data)) {
            setOrderCount(ordersPayload.data.length);
          }
        }
      } catch {
        // Keep cached profile if network request fails.
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    initProfile();

    return () => {
      isActive = false;
    };
  }, []);

  useGSAP(
    () => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (reducedMotion) return;

      const timeline = gsap.timeline({
        defaults: {
          ease: "power3.out",
        },
      });

      timeline.fromTo(
        ".profile-hero-content",
        {
          autoAlpha: 0,
          y: 24,
        },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
        },
      );

      timeline.fromTo(
        ".profile-overview-card",
        {
          autoAlpha: 0,
          y: 25,
        },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.65,
        },
        "-=0.35",
      );

      timeline.fromTo(
        ".profile-content-card",
        {
          autoAlpha: 0,
          y: 22,
        },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.12,
        },
        "-=0.35",
      );

      timeline.fromTo(
        ".profile-stat-card",
        {
          autoAlpha: 0,
          y: 12,
        },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.4,
          stagger: 0.08,
        },
        "-=0.3",
      );
    },
    {
      scope: pageRef,
    },
  );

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
        headers: getAuthHeaders({
          "Content-Type": "application/json",
        }),
        body: JSON.stringify({
          name: trimmedName,
        }),
      });

      const payload = await res.json();

      if (!res.ok || !payload.success || !payload.data?.user) {
        throw new Error(payload.message || "Unable to update profile.");
      }

      setAuthSession(token, payload.data.user);

      setUser(payload.data.user);
      setNameInput(payload.data.user.name);

      setStatusMsg({
        type: "success",
        text: "Your profile has been updated successfully.",
      });
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save changes.",
      });
    } finally {
      setSaving(false);
    }
  }

  function handleSignOut() {
    logoutUser();
    router.push("/login");
    router.refresh();
  }

  const avatarInitial = (user?.name?.trim()[0] || "U").toUpperCase();
  const isDirty = Boolean(user && nameInput.trim() !== user.name);

  if (loading) {
    return (
      <main className="profile-page" ref={pageRef}>
        <Container size="wide">
          <div className="profile-state-card">
            <LoadingSpinner label="Loading your profile..." />
          </div>
        </Container>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="profile-page" ref={pageRef}>
        <Container size="wide">
          <Reveal>
            <section className="profile-state-card">
              <div className="profile-empty-icon">
                <FiUser />
              </div>

              <p className="profile-eyebrow">YOUR PERSONAL SPACE</p>

              <h1>Sign in to view your profile.</h1>

              <p>
                Access your account details, order history, saved outfits, and
                personal wardrobe.
              </p>

              <Button
                type="button"
                size="lg"
                onClick={() => router.push("/login")}
              >
                Login / Sign Up
                <FiArrowUpRight />
              </Button>
            </section>
          </Reveal>
        </Container>
      </main>
    );
  }

  return (
    <main className="profile-page" ref={pageRef}>
      <Container size="wide">
        <header className="profile-hero">
          <div className="profile-hero-content">
            <BackButton
              href="/explore"
              label="Back to Explore"
              className="profile-back-button"
            />

            <div className="profile-title-row">
              <div>
                <p className="profile-eyebrow">YOUR PERSONAL SPACE</p>

                <SectionHeading
                  title="My Profile"
                  description="Manage your account and keep your style journey organized."
                  align="start"
                />
              </div>

              <button
                type="button"
                className="profile-signout-pill"
                onClick={handleSignOut}
              >
                <span className="profile-signout-icon" aria-hidden="true">
                  <FiLogOut />
                </span>
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        <section className="profile-grid">
          <aside className="profile-overview-card">
            <div className="profile-overview-top">
              <div className="profile-avatar-wrapper">
                <div className="profile-avatar">{avatarInitial}</div>

                <span className="profile-avatar-status" />
              </div>

              <p className="profile-eyebrow">ACCOUNT OVERVIEW</p>

              <h2>{user.name}</h2>

              <p className="profile-email">{user.email}</p>

              <div className="profile-badges">
                <span className="profile-role-badge">
                  {user.role === "admin" ? (
                    <>
                      <FiShield />
                      Admin Account
                    </>
                  ) : (
                    <>
                      <FiUser />
                      Customer
                    </>
                  )}
                </span>
              </div>
            </div>

            <div className="profile-member-info">
              <span>MEMBER SINCE</span>
              <strong>{formatMemberDate(user.createdAt)}</strong>
            </div>

            <div className="profile-stats-grid">
              <Link href="/order" className="profile-stat-card">
                <span className="profile-stat-icon">
                  <FiBox />
                </span>

                <strong>{orderCount ?? "—"}</strong>

                <span>Orders</span>
              </Link>

              <Link href="/wishlist" className="profile-stat-card">
                <span className="profile-stat-icon">
                  <FiHeart />
                </span>

                <strong>{wishlistCount}</strong>

                <span>Wishlist</span>
              </Link>

              <Link href="/cart" className="profile-stat-card">
                <span className="profile-stat-icon">
                  <FiShoppingBag />
                </span>

                <strong>{cartCount}</strong>

                <span>In Cart</span>
              </Link>
            </div>
          </aside>

          <div className="profile-main-content">
            <section className="profile-details-card profile-content-card">
              <div className="profile-section-heading">
                <div className="profile-section-icon">
                  <FiUser />
                </div>

                <div className="profile-section-heading-text">
                  <h2>Account Details</h2>
                  <p>Update your personal information.</p>
                </div>

                {isDirty && (
                  <span className="profile-dirty-badge">Unsaved changes</span>
                )}
              </div>

              {statusMsg && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`profile-alert ${
                    statusMsg.type === "success"
                      ? "profile-alert--success"
                      : "profile-alert--error"
                  }`}
                >
                  {statusMsg.type === "success" ? <FiCheck /> : <FiShield />}

                  <span>{statusMsg.text}</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="profile-form">
                <div className="profile-field-box">
                  <div className="profile-field-top">
                    <label htmlFor="profile-name">Full Name</label>
                    <span className="profile-char-count">
                      {nameInput.trim().length} chars
                    </span>
                  </div>

                  <input
                    id="profile-name"
                    type="text"
                    value={nameInput}
                    onChange={(e) => {
                      setNameInput(e.target.value);
                      if (statusMsg) setStatusMsg(null);
                    }}
                    placeholder="Your full name"
                    autoComplete="name"
                    minLength={2}
                    required
                  />
                </div>

                <div className="profile-field-box profile-field-box--locked">
                  <div className="profile-field-top">
                    <label htmlFor="profile-email">Email Address</label>
                    <span className="profile-locked-tag">
                      <FiLock aria-hidden="true" />
                      Locked
                    </span>
                  </div>

                  <input
                    id="profile-email"
                    type="email"
                    value={user.email}
                    disabled
                    readOnly
                  />

                  <small>
                    Your registered email address cannot be changed here.
                  </small>
                </div>

                <div className="profile-form-footer">
                  <p>
                    {isDirty
                      ? "Ready to apply your updated display name."
                      : "Keep your account information up to date."}
                  </p>

                  <div className="profile-form-actions">
                    {isDirty && (
                      <button
                        type="button"
                        className="profile-reset-btn"
                        disabled={saving}
                        onClick={() => {
                          setNameInput(user.name || "");
                          setStatusMsg(null);
                        }}
                      >
                        <FiRotateCcw aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    )}

                    <button
                      type="submit"
                      className="profile-save-btn"
                      disabled={saving || !isDirty}
                    >
                      <span>{saving ? "Saving..." : "Save Changes"}</span>
                      {!saving && <FiArrowUpRight aria-hidden="true" />}
                    </button>
                  </div>
                </div>
              </form>
            </section>

            <section className="profile-shortcuts-card profile-content-card">
              <div className="profile-section-heading">
                <div className="profile-section-icon">
                  <FiCamera />
                </div>

                <div>
                  <h2>Your Style Journey</h2>
                  <p>Quickly access your wardrobe and shopping activity.</p>
                </div>
              </div>

              <div className="profile-links-grid">
                <Link href="/order" className="profile-shortcut-card">
                  <div className="profile-shortcut-icon">
                    <FiBox />
                  </div>

                  <div className="profile-shortcut-content">
                    <strong>My Orders</strong>
                    <span>Track active and past purchases.</span>
                  </div>

                  <FiArrowUpRight className="profile-shortcut-arrow" />
                </Link>

                <Link href="/wishlist" className="profile-shortcut-card">
                  <div className="profile-shortcut-icon">
                    <FiHeart />
                  </div>

                  <div className="profile-shortcut-content">
                    <strong>Saved Wishlist</strong>
                    <span>Explore your favorite pieces.</span>
                  </div>

                  <FiArrowUpRight className="profile-shortcut-arrow" />
                </Link>

                <Link href="/explore/try-on" className="profile-shortcut-card">
                  <div className="profile-shortcut-icon">
                    <FiCamera />
                  </div>

                  <div className="profile-shortcut-content">
                    <strong>Virtual Try-On</strong>
                    <span>Preview outfits before buying.</span>
                  </div>

                  <FiArrowUpRight className="profile-shortcut-arrow" />
                </Link>

                <Link href="/cart" className="profile-shortcut-card">
                  <div className="profile-shortcut-icon">
                    <FiShoppingBag />
                  </div>

                  <div className="profile-shortcut-content">
                    <strong>Shopping Cart</strong>
                    <span>Continue with your selected items.</span>
                  </div>

                  <FiArrowUpRight className="profile-shortcut-arrow" />
                </Link>

                {user.role === "admin" && (
                  <Link href="/admin" className="profile-shortcut-card">
                    <div className="profile-shortcut-icon">
                      <FiShield />
                    </div>

                    <div className="profile-shortcut-content">
                      <strong>Admin Dashboard</strong>
                      <span>Manage your store and orders.</span>
                    </div>

                    <FiArrowUpRight className="profile-shortcut-arrow" />
                  </Link>
                )}
              </div>
            </section>
          </div>
        </section>
      </Container>
    </main>
  );
}