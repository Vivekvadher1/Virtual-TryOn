"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { IoMdClose } from "react-icons/io";
import { RxHamburgerMenu } from "react-icons/rx";
import { GiNestedHearts } from "react-icons/gi";
import { readWishlist, WISHLIST_UPDATED_EVENT } from "@/utils/wishlist";

function getWishlistCount(): number {
  if (typeof window === "undefined") return 0;
  return readWishlist().length;
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    const syncCount = () => {
      setWishlistCount(getWishlistCount());
    };

    syncCount();

    window.addEventListener(WISHLIST_UPDATED_EVENT, syncCount);
    window.addEventListener("storage", syncCount);

    return () => {
      window.removeEventListener(WISHLIST_UPDATED_EVENT, syncCount);
      window.removeEventListener("storage", syncCount);
    };
  }, []);

  return (
    <nav className="navbar">
      <div className="logo">
        VIRTUAL<span>AI</span>
      </div>

      <button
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
          href="/login"
          className="mobile-login"
          onClick={() => setMenuOpen(false)}
        >
          Login
        </Link>
      </div>

      <div className="nav-actions">
        <Link href="/login" className="login-btn">
          Login
        </Link>
      </div>
    </nav>
  );
}
