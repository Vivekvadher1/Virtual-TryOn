"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IoMdClose } from "react-icons/io";
import { RxHamburgerMenu } from "react-icons/rx";
import { GiNestedHearts } from "react-icons/gi";
import {
  FiShoppingBag,
  FiArrowUpRight,
  FiUser,
  FiLogOut,
} from "react-icons/fi";

import { readWishlist, WISHLIST_UPDATED_EVENT } from "@/utils/wishlist";

import {
  AUTH_UPDATED_EVENT,
  AuthUser,
  getStoredUser,
  logoutUser,
  syncSessionWithServerBoot,
} from "@/utils/auth";

import { useCart } from "@/context/CartContext";
import { ChevronRight } from "lucide-react";

function getWishlistCount(): number {
  if (typeof window === "undefined") return 0;
  return readWishlist().length;
}

function NavbarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems: cartCount } = useCart();

  const navRef = useRef<HTMLElement>(null);
  const recallBtnRef = useRef<HTMLButtonElement>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolledPast, setScrolledPast] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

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

  useEffect(() => {
    const onScroll = () => {
      const past = window.scrollY > 120;
      setScrolledPast(past);
      if (!past) {
        setRevealed(false);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let isActive = true;

    Promise.resolve().then(() => {
      if (isActive) {
        setMenuOpen(false);
        setRevealed(false);
      }
    });

    return () => {
      isActive = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (!revealed && !menuOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setRevealed(false);
      }
    };

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      const inNav = navRef.current?.contains(target);
      const inRecall = recallBtnRef.current?.contains(target);
      const inPanel = document
        .getElementById("mobile-navigation")
        ?.contains(target);

      if (!inNav && !inRecall && !inPanel) {
        setRevealed(false);
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);
    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      window.removeEventListener("keydown", handleEscape);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [revealed, menuOpen]);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  function handleLogout() {
    logoutUser();
    setCurrentUser(null);
    setMenuOpen(false);
    setRevealed(false);
    router.push("/login");
    router.refresh();
  }

  const firstName = currentUser?.name?.trim().split(/\s+/)[0] || "Account";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  const closeMenu = () => {
    setMenuOpen(false);
    setRevealed(false);
  };

  const navItems = [
    { label: "Home", href: "/" },
    { label: "Explore", href: "/explore" },
    { label: "About", href: "/about" },
  ];

  return (
    <>
      {scrolledPast && !revealed && (
        <button
          ref={recallBtnRef}
          type="button"
          className="navbar-recall-btn"
          onClick={() => setRevealed(true)}
          aria-label="Show navigation bar"
        >
          <span className="navbar-recall-dot" aria-hidden="true" />
          <span>Menu</span>
          <ChevronRight className="navbar-recall-icon" aria-hidden="true" />
        </button>
      )}

      <nav
        ref={navRef}
        className={`navbar ${revealed ? "is-revealed" : ""}`}
        aria-label="Primary navigation"
      >
        {/* Brand */}
        <Link
          href="/"
          className="navbar-brand"
          aria-label="Virtual AI home"
          onClick={closeMenu}
        >
          <span className="navbar-brand-mark" aria-hidden="true">
            <span>V</span>
            <span>A</span>
          </span>

          <span className="navbar-brand-copy">
            <span className="navbar-brand-name">
              VIRTUAL<span>AI</span>
            </span>
            <span className="navbar-brand-caption">YOUR STYLE, REIMAGINED</span>
          </span>
        </Link>

        {/* Desktop primary navigation */}
        <div className="navbar-center">
          <div className="navbar-nav-rail">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setRevealed(false)}
                className={`navbar-nav-link ${
                  isActive(item.href) ? "is-active" : ""
                }`}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}

            {currentUser && (
              <Link
                href="/order"
                onClick={() => setRevealed(false)}
                className={`navbar-nav-link ${
                  isActive("/order") ? "is-active" : ""
                }`}
                aria-current={isActive("/order") ? "page" : undefined}
              >
                Orders
              </Link>
            )}

            {currentUser?.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setRevealed(false)}
                className="navbar-nav-link navbar-admin-link"
              >
                Admin
                <FiArrowUpRight aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        {/* Desktop commerce and account actions */}
        <div className="navbar-actions">
          <Link
            href="/wishlist"
            onClick={() => setRevealed(false)}
            className={`navbar-icon-link ${
              isActive("/wishlist") ? "is-active" : ""
            }`}
            aria-label={`Wishlist, ${wishlistCount} saved items`}
            title="Wishlist"
          >
            <GiNestedHearts aria-hidden="true" />
            {wishlistCount > 0 && (
              <span className="navbar-count">{wishlistCount}</span>
            )}
          </Link>

          <Link
            href="/cart"
            onClick={() => setRevealed(false)}
            className={`navbar-icon-link ${
              isActive("/cart") ? "is-active" : ""
            }`}
            aria-label={`Shopping bag, ${cartCount} items`}
            title="Shopping bag"
          >
            <FiShoppingBag aria-hidden="true" />
            {cartCount > 0 && <span className="navbar-count">{cartCount}</span>}
          </Link>

          <span className="navbar-action-divider" aria-hidden="true" />

          {currentUser ? (
            <div className="navbar-account">
              <Link
                href="/profile"
                onClick={() => setRevealed(false)}
                className="navbar-account-link"
                title={currentUser.email}
              >
                <span className="navbar-account-avatar">
                  {firstName.charAt(0).toUpperCase()}
                </span>
                <span className="navbar-account-name">{firstName}</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="navbar-signout"
                aria-label="Sign out"
                title="Sign out"
              >
                <FiLogOut aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={() => setRevealed(false)}
              className="navbar-login"
            >
              <span>Sign in</span>
              <span className="navbar-login-arrow">
                <FiArrowUpRight aria-hidden="true" />
              </span>
            </Link>
          )}

          {revealed && (
            <button
              type="button"
              className="navbar-signout"
              onClick={() => setRevealed(false)}
              aria-label="Hide navigation bar"
              title="Hide navigation bar"
            >
              <IoMdClose aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className={`navbar-menu-toggle ${menuOpen ? "is-open" : ""}`}
          onClick={() => setMenuOpen((previous) => !previous)}
          aria-label={
            menuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
        >
          <span className="navbar-toggle-icon">
            {menuOpen ? <IoMdClose /> : <RxHamburgerMenu />}
          </span>
        </button>
      </nav>

      {/* Mobile navigation backdrop */}
      <div
        className={`navbar-mobile-backdrop ${menuOpen ? "is-visible" : ""}`}
        onClick={closeMenu}
        aria-hidden="true"
      />

      {/* Dedicated mobile navigation */}
      <aside
        id="mobile-navigation"
        className={`navbar-mobile-panel ${menuOpen ? "is-open" : ""}`}
        aria-label="Mobile navigation"
        aria-hidden={!menuOpen}
      >
        <div className="navbar-mobile-panel-inner">
          <div className="navbar-mobile-heading">
            <div>
              <span className="navbar-mobile-eyebrow">VIRTUAL AI</span>
              <p>Explore your style.</p>
            </div>

            <span className="navbar-mobile-heading-mark">VA.</span>
          </div>

          <div className="navbar-mobile-main-links">
            {navItems.map((item, index) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                tabIndex={menuOpen ? 0 : -1}
                className={`navbar-mobile-link ${
                  isActive(item.href) ? "is-active" : ""
                }`}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                <span className="navbar-mobile-link-number">0{index + 1}</span>
                <span>{item.label}</span>
                <FiArrowUpRight aria-hidden="true" />
              </Link>
            ))}

            {currentUser && (
              <Link
                href="/order"
                onClick={closeMenu}
                tabIndex={menuOpen ? 0 : -1}
                className={`navbar-mobile-link ${
                  isActive("/order") ? "is-active" : ""
                }`}
              >
                <span className="navbar-mobile-link-number">04</span>
                <span>Orders</span>
                <FiArrowUpRight aria-hidden="true" />
              </Link>
            )}

            {currentUser?.role === "admin" && (
              <Link
                href="/admin"
                onClick={closeMenu}
                tabIndex={menuOpen ? 0 : -1}
                className="navbar-mobile-link"
              >
                <span className="navbar-mobile-link-number">05</span>
                <span>Admin Panel</span>
                <FiArrowUpRight aria-hidden="true" />
              </Link>
            )}
          </div>

          <div className="navbar-mobile-quick-links">
            <Link
              href="/wishlist"
              onClick={closeMenu}
              tabIndex={menuOpen ? 0 : -1}
              className="navbar-mobile-quick-link"
            >
              <span>
                <GiNestedHearts aria-hidden="true" />
                Wishlist
              </span>
              <span className="navbar-mobile-quick-count">{wishlistCount}</span>
            </Link>

            <Link
              href="/cart"
              onClick={closeMenu}
              tabIndex={menuOpen ? 0 : -1}
              className="navbar-mobile-quick-link"
            >
              <span>
                <FiShoppingBag aria-hidden="true" />
                Shopping bag
              </span>
              <span className="navbar-mobile-quick-count">{cartCount}</span>
            </Link>
          </div>

          <div className="navbar-mobile-account">
            {currentUser ? (
              <>
                <Link
                  href="/profile"
                  onClick={closeMenu}
                  tabIndex={menuOpen ? 0 : -1}
                  className="navbar-mobile-profile"
                >
                  <span className="navbar-mobile-profile-avatar">
                    {firstName.charAt(0).toUpperCase()}
                  </span>
                  <span>
                    <small>YOUR ACCOUNT</small>
                    <strong>{currentUser.name}</strong>
                  </span>
                  <FiArrowUpRight aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="navbar-mobile-logout"
                  tabIndex={menuOpen ? 0 : -1}
                >
                  <FiLogOut aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={closeMenu}
                tabIndex={menuOpen ? 0 : -1}
                className="navbar-mobile-login"
              >
                <span>
                  <FiUser aria-hidden="true" />
                  Sign in / Create account
                </span>
                <FiArrowUpRight aria-hidden="true" />
              </Link>
            )}
          </div>

          <div className="navbar-mobile-footer">
            <span>VIRTUAL AI</span>
            <span>STYLE WITHOUT LIMITS</span>
          </div>
        </div>
      </aside>
    </>
  );
}

export default function Navbar() {
  return (
    <Suspense fallback={null}>
      <NavbarContent />
    </Suspense>
  );
}
