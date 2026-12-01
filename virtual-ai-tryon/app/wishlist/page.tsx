"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import type { Product } from "@/types/product";
import {
  readWishlist,
  removeWishlistItem,
  writeWishlist,
  type WishlistItem,
} from "@/utils/wishlist";

interface WishlistedProductEntry {
  product: Product;
  savedItem: WishlistItem;
  displayImage: string;
}

function resolveVariantImage(product: Product, color: string | null): string {
  const variants = product.colorVariants ?? [];
  const matched = color
    ? variants.find(
      (v) => v.color.trim().toLowerCase() === color.trim().toLowerCase(),
    )
    : undefined;

  const rawUrl = matched?.image || variants[0]?.image || product.image;
  return rawUrl.replace(/^http:\/\//i, "https://");
}

// Wishlist page
export default function WishlistPage() {
  // Stores the products and saved variant details for the customer.
  const [wishlistEntries, setWishlistEntries] = useState<
    WishlistedProductEntry[]
  >([]);

  // Tracks whether wishlist products are loading.
  const [loading, setLoading] = useState(true);

  // Stores any error.
  const [error, setError] = useState("");

  // Fetch wishlist products.
  useEffect(() => {
    const fetchWishlist = async () => {
      try {
        setLoading(true);
        setError("");

        const savedItems = readWishlist();

        if (savedItems.length === 0) {
          setWishlistEntries([]);
          return;
        }

        // Fetch all products from the backend.
        const response = await fetch("http://localhost:5000/api/products");

        if (!response.ok) {
          throw new Error("Failed to fetch products.");
        }

        const result: { success: boolean; data: Product[] } =
          await response.json();

        const list: Product[] = Array.isArray(result.data) ? result.data : [];
        console.log(
          "Saved IDs:",
          savedItems.map((i) => i.productId),
        );
        console.log(
          "API IDs:",
          list.map((p) => p._id),
        );

        if (!result.success) {
          throw new Error("Unable to load wishlist products.");
        }

        const productMap = new Map(
          result.data.map((product) => [String(product._id).trim(), product]),
        );

        const entries: WishlistedProductEntry[] = savedItems
          .map((savedItem) => {
            const key = String(savedItem.productId).trim();
            const product = productMap.get(key);
            if (!product) return null;

            return {
              product,
              savedItem,
              displayImage: resolveVariantImage(product, savedItem.color),
            };
          })

          .filter((entry): entry is WishlistedProductEntry => entry !== null);

        // Prune stale IDs that no longer exist in the backend products list.
        const validSavedItems = entries.map((entry) => entry.savedItem);
        if (validSavedItems.length !== savedItems.length) {
          writeWishlist(validSavedItems);
        }

        setWishlistEntries(entries);
      } catch (err) {
        console.error("Wishlist fetching error:", err);

        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchWishlist();
  }, []);

  // Remove a product from the wishlist.
  const handleRemoveFromWishlist = (savedItem: WishlistItem) => {
    removeWishlistItem(savedItem.productId, savedItem.color, savedItem.size);

    setWishlistEntries((previousEntries) =>
      previousEntries.filter(
        (entry) =>
          !(
            entry.savedItem.productId === savedItem.productId &&
            entry.savedItem.color === savedItem.color &&
            entry.savedItem.size === savedItem.size
          ),
      ),
    );
  };

  // Loading state.
  if (loading) {
    return (
      <main className="wishlist-page">
        <div className="wishlist-status-card">
          <span className="wishlist-badge">SAVED PICKS</span>
          <p className="wishlist-status-text">Loading your wishlist...</p>
        </div>
      </main>
    );
  }

  // Error state.
  if (error) {
    return (
      <main className="wishlist-page">
        <div className="wishlist-status-card">
          <span className="wishlist-badge">SOMETHING WENT WRONG</span>
          <h1>Unable to Load Wishlist</h1>
          <p className="wishlist-status-text">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="wishlist-page">
      <section className="wishlist-container">
        <div className="wishlist-header">
          <span className="wishlist-badge">YOUR CURATED EDIT</span>
          <h1>
            My <span>Wishlist</span>
          </h1>
          <p className="wishlist-count">
            {wishlistEntries.length} saved{" "}
            {wishlistEntries.length === 1 ? "product" : "products"}
          </p>
        </div>

        {/* Empty wishlist state */}
        {wishlistEntries.length === 0 ? (
          <div className="wishlist-empty">
            <span className="wishlist-empty-badge">EMPTY WISHLIST</span>
            <h2>Your wishlist is empty</h2>
            <p>Save your favourite products to find them here.</p>

            <Link href="/explore" className="wishlist-empty-btn">
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="wishlist-grid">
            {wishlistEntries.map(({ product, savedItem, displayImage }) => {
              const variantSummary = [
                savedItem.color ? `Color: ${savedItem.color}` : null,
                savedItem.size ? `Size: ${savedItem.size}` : null,
              ]
                .filter(Boolean)
                .join(" • ");

              return (
                <div
                  key={`${product._id}-${savedItem.color ?? "no-color"}-${savedItem.size ?? "no-size"}`}
                  className="wishlist-card"
                >
                  <Link
                    href={`/explore/${product._id}?color=${encodeURIComponent(savedItem.color ?? "")}&size=${encodeURIComponent(savedItem.size ?? "")}`}
                    className="wishlist-card-link"
                  >
                    <div className="wishlist-image-wrap">
                      <Image
                        src={displayImage}
                        alt={
                          savedItem.color
                            ? `${product.name} - ${savedItem.color}`
                            : product.name
                        }
                        width={400}
                        height={450}
                      />
                    </div>

                    <div className="wishlist-card-body">
                      <h2>{product.name}</h2>
                      {variantSummary && (
                        <p className="wishlist-variant-info">
                          {variantSummary}
                        </p>
                      )}
                    </div>
                  </Link>

                  <div className="wishlist-card-footer">
                    <div className="wishlist-card-meta">
                      <span className="wishlist-category">
                        {product.category}
                      </span>
                      <span className="wishlist-price">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="wishlist-remove-btn"
                      onClick={() => handleRemoveFromWishlist(savedItem)}
                    >
                      ♥ Remove from Wishlist
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
