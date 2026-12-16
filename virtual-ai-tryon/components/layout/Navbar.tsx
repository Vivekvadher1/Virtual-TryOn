"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { IoMdClose } from "react-icons/io";
import { RxHamburgerMenu } from "react-icons/rx";
import { GiNestedHearts } from "react-icons/gi";
import { readWishlist, WISHLIST_UPDATED_EVENT } from "@/utils/wishlist";
import { usePathname, useRouter } from "next/navigation";
import {
  AUTH_UPDATED_EVENT,
  AuthUser,
  getStoredUser,
  logoutUser,
  syncSessionWithServerBoot,
} from "@/utils/auth";
import { useCart } from "@/context/CartContext";
import { FiShoppingBag } from "react-icons/fi";

/**
 * Returns the current count of items saved in the wishlist.
 */
function getWishlistCount(): number {
  if (typeof window === "undefined") return 0;
  return readWishlist().length;
}

/**
 * Inner storefront navigation bar that reads `usePathname()` inside `<Suspense>`.
 */
function NavbarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems: cartCount } = useCart();

  const [menuOpen, setMenuOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let isActive = true;

    // Sync wishlist count across local updates and cross-tab storage changes
    const syncCount = () => {
      setWishlistCount(getWishlistCount());
    };

    // Sync signed-in user profile when login/logout occurs
    const syncAuth = () => {
      setCurrentUser(getStoredUser());
    };

    syncCount();
    syncAuth();

    syncSessionWithServerBoot().then((valid) => {
      if (!isActive) return;
      setCurrentUser(valid ? getStoredUser() : null);
    });

    window.addEventListener(WISHLIST_UPDATED_EVENT, syncCount);
    window.addEventListener(AUTH_UPDATED_EVENT, syncAuth);
    window.addEventListener("storage", syncCount);
    window.addEventListener("storage", syncAuth);

    return () => {
      isActive = false;
      window.removeEventListener(WISHLIST_UPDATED_EVENT, syncCount);
      window.removeEventListener(AUTH_UPDATED_EVENT, syncAuth);
      window.removeEventListener("storage", syncCount);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  // Use the dedicated AdminNavbar inside /admin pages instead of the storefront bar
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  /**
   * Clears the active session, closes mobile drawer, and returns to /login.
   */
  function handleLogout() {
    logoutUser();
    setCurrentUser(null);
    setMenuOpen(false);
    router.push("/login");
    router.refresh();
  }

  // First name keeps the pill badge compact in the navbar
  const firstName = currentUser?.name?.trim().split(/\s+/)[0] || "Account";

  return (
    <nav className="navbar" aria-label="Primary navigation">
      <Link href="/" className="logo" onClick={() => setMenuOpen(false)}>
        VIRTUAL<span>AI</span>
      </Link>

      <button
        type="button"
        className="menu-toggle"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation menu"
        aria-expanded={menuOpen}
      >
        {menuOpen ? <IoMdClose /> : <RxHamburgerMenu />}
      </button>

      <div className={`nav-links ${menuOpen ? "active" : ""}`}>
        <Link href="/" onClick={() => setMenuOpen(false)}>
          Home
        </Link>

        <Link href="/explore" onClick={() => setMenuOpen(false)}>
          Explore
        </Link>

        <Link href="/about" onClick={() => setMenuOpen(false)}>
          About
        </Link>

        <Link
          className="wishlist-nav-link"
          href="/wishlist"
          onClick={() => setMenuOpen(false)}
        >
          <span className="wishlist-label">
            <GiNestedHearts className="wishlist-icon" aria-hidden="true" />
            <span>Wishlist</span>
          </span>
          {wishlistCount > 0 && (
            <span
              className="wishlist-count"
              aria-label={`${wishlistCount} saved items`}
            >
              {wishlistCount}
            </span>
          )}
        </Link>

        <Link
          className="cart-nav-link"
          href="/cart"
          onClick={() => setMenuOpen(false)}
        >
          <span className="cart-label">
            <FiShoppingBag className="cart-icon" aria-hidden="true" />
            <span>Cart</span>
          </span>
          {cartCount > 0 && (
            <span
              className="cart-count"
              aria-label={`${cartCount} items in cart`}
            >
              {cartCount}
            </span>
          )}
        </Link>

        {currentUser && (
          <Link href="/order" onClick={() => setMenuOpen(false)}>
            Orders
          </Link>
        )}

        {/* Quick link to Admin Panel for authenticated admin accounts */}
        {currentUser?.role === "admin" && (
          <Link
            href="/admin"
            className="admin-nav-link"
            onClick={() => setMenuOpen(false)}
          >
            Admin
          </Link>
        )}

        {/* Mobile auth controls */}
        {currentUser ? (
          <div className="mobile-auth-group">
            <Link href="/profile" className="mobile-user-label">
              Signed in as {currentUser.name}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="mobile-logout-btn"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="mobile-login"
            onClick={() => setMenuOpen(false)}
          >
            Sign In / Sign Up
          </Link>
        )}
      </div>

      {/* Desktop auth actions */}
      <div className="nav-actions">
        {currentUser ? (
          <>
            <Link
              href="/profile"
              className="nav-user-pill"
              title={currentUser.email}
            >
              {firstName}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="nav-logout-btn"
            >
              Sign Out
            </button>
          </>
        ) : (
          <Link href="/login" className="login-btn">
            Sign In / Sign Up
          </Link>
        )}
      </div>
    </nav>
  );
}

/**
 * Main storefront navigation bar wrapped in Suspense for Next.js URL hooks.
 */
export default function Navbar() {
  return (
    <Suspense fallback={null}>
      <NavbarContent />
    </Suspense>
  );
}
