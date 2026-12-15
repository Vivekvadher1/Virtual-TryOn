
"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IoMdClose } from "react-icons/io";
import { RxHamburgerMenu } from "react-icons/rx";
import { GiNestedHearts } from "react-icons/gi";
import { FiShoppingBag } from "react-icons/fi";
import { usePathname, useRouter } from "next/navigation";

import { gsap, useGSAP } from "@/lib/gsap";
import { readWishlist, WISHLIST_UPDATED_EVENT } from "@/utils/wishlist";
import {
  AUTH_UPDATED_EVENT,
  AuthUser,
  getStoredUser,
  logoutUser,
  syncSessionWithServerBoot,
} from "@/utils/auth";
import { useCart } from "@/context/CartContext";

/**
 * Returns the current count of items saved in the wishlist.
 */
function getWishlistCount(): number {
  if (typeof window === "undefined") return 0;
  return readWishlist().length;
}

/**
 * Storefront navigation.
 *
 * Existing authentication, wishlist, cart, and routing logic is preserved.
 */
function NavbarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems: cartCount } = useCart();

  const navbarRef = useRef<HTMLElement>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  // Subtle entrance animation for the brand, navigation, and account actions.
  useGSAP(
    () => {
      const motion = gsap.matchMedia();

      motion.add("(prefers-reduced-motion: no-preference)", () => {
        const entrance = gsap.timeline({
          defaults: {
            ease: "power3.out",
          },
        });

        entrance
          .fromTo(
            ".logo",
            { opacity: 0, y: -12 },
            { opacity: 1, y: 0, duration: 0.65 },
          )
          .fromTo(
            ".nav-links > a",
            { opacity: 0, y: -10 },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              stagger: 0.07,
            },
            "-=0.35",
          )
          .fromTo(
            ".nav-actions > *",
            { opacity: 0, y: -8 },
            {
              opacity: 1,
              y: 0,
              duration: 0.4,
              stagger: 0.08,
            },
            "-=0.3",
          );
      });

      return () => motion.revert();
    },
    { scope: navbarRef },
  );

  // Synchronize wishlist and authentication state.
  useEffect(() => {
    let isActive = true;

    const syncCount = () => {
      setWishlistCount(getWishlistCount());
    };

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

  // Use the dedicated AdminNavbar inside /admin pages.
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  function handleLogout() {
    logoutUser();
    setCurrentUser(null);
    setMenuOpen(false);
    router.push("/login");
    router.refresh();
  }

  const firstName =
    currentUser?.name?.trim().split(/\s+/)[0] || "Account";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  return (
    <nav
      ref={navbarRef}
      className="navbar"
      aria-label="Primary navigation"
    >
      {/* Brand */}
      <Link
        href="/"
        className="logo"
        onClick={closeMenu}
        aria-label="Virtual AI home"
      >
        VIRTUAL<span>AI</span>
        <span className="logo-mark" aria-hidden="true" />
      </Link>

      {/* Mobile menu toggle */}
      <button
        type="button"
        className="menu-toggle"
        onClick={() => setMenuOpen((open) => !open)}
        aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={menuOpen}
        aria-controls="primary-nav-links"
      >
        {menuOpen ? <IoMdClose /> : <RxHamburgerMenu />}
      </button>

      {/* Primary links */}
      <div
        id="primary-nav-links"
        className={`nav-links ${menuOpen ? "active" : ""}`}
      >
        <Link
          href="/"
          className={isActive("/") ? "is-active" : ""}
          aria-current={isActive("/") ? "page" : undefined}
          onClick={closeMenu}
        >
          Home
        </Link>

        <Link
          href="/explore"
          className={isActive("/explore") ? "is-active" : ""}
          aria-current={isActive("/explore") ? "page" : undefined}
          onClick={closeMenu}
        >
          Explore
        </Link>

        <Link
          href="/about"
          className={isActive("/about") ? "is-active" : ""}
          aria-current={isActive("/about") ? "page" : undefined}
          onClick={closeMenu}
        >
          About
        </Link>

        <Link
          className={`wishlist-nav-link ${
            isActive("/wishlist") ? "is-active" : ""
          }`}
          href="/wishlist"
          aria-current={isActive("/wishlist") ? "page" : undefined}
          onClick={closeMenu}
        >
          <span className="wishlist-label">
            <GiNestedHearts
              className="wishlist-icon"
              aria-hidden="true"
            />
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
          className={`cart-nav-link ${
            isActive("/cart") ? "is-active" : ""
          }`}
          href="/cart"
          aria-current={isActive("/cart") ? "page" : undefined}
          onClick={closeMenu}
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
          <Link
            href="/order"
            className={isActive("/order") ? "is-active" : ""}
            onClick={closeMenu}
          >
            Orders
          </Link>
        )}

        {currentUser?.role === "admin" && (
          <Link
            href="/admin"
            className="admin-nav-link"
            onClick={closeMenu}
          >
            Admin
          </Link>
        )}

        {/* Mobile authentication controls */}
        {currentUser ? (
          <div className="mobile-auth-group">
            <Link
              href="/profile"
              className="mobile-user-label"
              onClick={closeMenu}
            >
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
            onClick={closeMenu}
          >
            Sign In / Sign Up
          </Link>
        )}
      </div>

      {/* Desktop authentication actions */}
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
            Sign In <span>/ Sign Up</span>
          </Link>
        )}
      </div>
    </nav>
  );
}

/**
 * Suspense boundary retained for Next.js URL hooks.
 */
export default function Navbar() {
  return (
    <Suspense fallback={null}>
      <NavbarContent />
    </Suspense>
  );
}
