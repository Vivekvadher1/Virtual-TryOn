"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FiArrowRight,
  FiArrowUpRight,
  FiHeart,
  FiRefreshCw,
  FiShoppingBag,
  FiTrash2,
} from "react-icons/fi";

import type { Product } from "@/types/product";
import {
  readWishlist,
  removeWishlistItem,
  subscribeWishlistUpdates,
  writeWishlist,
  type WishlistItem,
} from "@/utils/wishlist";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import Container from "@/components/ui/Container";
import { gsap, useGSAP } from "@/lib/gsap";

interface WishlistedProductEntry {
  product: Product;
  savedItem: WishlistItem;
  displayImage: string;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

function resolveVariantImage(product: Product, color: string | null): string {
  const variants = product.colorVariants ?? [];

  const matched = color
    ? variants.find(
        (variant) =>
          variant.color.trim().toLowerCase() === color.trim().toLowerCase(),
      )
    : undefined;

  const rawUrl = matched?.image || variants[0]?.image || product.image;

  return rawUrl.replace(/^http:\/\//i, "https://");
}

function normalizeVariantKey(
  productId: string,
  color: string | null,
  size: string | null,
): string {
  return [
    productId.trim(),
    (color ?? "").trim().toLowerCase(),
    (size ?? "").trim().toLowerCase(),
  ].join("::");
}

function getVariantSummary(savedItem: WishlistItem): string[] {
  return [
    savedItem.color ? `Color: ${savedItem.color}` : null,
    savedItem.size ? `Size: ${savedItem.size}` : null,
  ].filter((value): value is string => Boolean(value));
}

export default function WishlistPage() {
  const pageRef = useRef<HTMLElement>(null);

  const [wishlistEntries, setWishlistEntries] = useState<
    WishlistedProductEntry[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadWishlist = useCallback(async (showSpinner: boolean) => {
    try {
      if (showSpinner) {
        setLoading(true);
      }

      setError("");

      const savedItems = readWishlist();

      if (savedItems.length === 0) {
        setWishlistEntries([]);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/products`);

      if (!response.ok) {
        throw new Error("We couldn't retrieve your saved products.");
      }

      const result: {
        success: boolean;
        data: Product[];
      } = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error("Your wishlist could not be loaded. Please try again.");
      }

      const productMap = new Map(
        result.data.map((product) => [String(product._id).trim(), product]),
      );

      const entries: WishlistedProductEntry[] = savedItems
        .map((savedItem) => {
          const product = productMap.get(String(savedItem.productId).trim());

          if (!product) {
            return null;
          }

          return {
            product,
            savedItem,
            displayImage: resolveVariantImage(product, savedItem.color),
          };
        })
        .filter((entry): entry is WishlistedProductEntry => entry !== null);

      // Remove saved entries whose products are no longer in the catalogue.
      if (entries.length !== savedItems.length) {
        writeWishlist(entries.map((entry) => entry.savedItem));
      }

      setWishlistEntries(entries);
    } catch (err) {
      console.error("Wishlist fetching error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your wishlist.",
      );
    } finally {
      if (showSpinner) {
        setLoading(false);
      }
    }
  }, []);

  // Schedule the initial load outside the synchronous effect execution.
  useEffect(() => {
    const initialLoadTimer = window.setTimeout(() => {
      void loadWishlist(true);
    }, 0);

    const unsubscribe = subscribeWishlistUpdates(() => {
      void loadWishlist(false);
    });

    return () => {
      window.clearTimeout(initialLoadTimer);
      unsubscribe();
    };
  }, [loadWishlist]);

  useGSAP(
    () => {
      const page = pageRef.current;

      if (!page || loading || error) {
        return;
      }

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (prefersReducedMotion) {
        gsap.set(
          [
            ".wishlist-intro",
            ".wishlist-summary",
            ".wishlist-card",
            ".wishlist-empty",
            ".wishlist-empty-heart",
            ".wishlist-empty-ring",
          ],
          { clearProps: "all" },
        );
        return;
      }

      const introElements = page.querySelectorAll(
        ".wishlist-intro > *, .wishlist-summary",
      );

      if (introElements.length > 0) {
        gsap.fromTo(
          introElements,
          {
            y: 22,
            opacity: 0,
          },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            stagger: 0.09,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
        );
      }

      const cards = page.querySelectorAll(".wishlist-card");

      if (cards.length > 0) {
        gsap.fromTo(
          cards,
          {
            y: 28,
            opacity: 0,
            scale: 0.985,
          },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.7,
            stagger: 0.075,
            delay: 0.12,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
        );
      }

      const emptyState = page.querySelector(".wishlist-empty");

      if (emptyState) {
        gsap.fromTo(
          emptyState,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
        );

        gsap.to(".wishlist-empty-heart", {
          scale: 1.12,
          y: -3,
          duration: 1.15,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        gsap.to(".wishlist-empty-ring--outer", {
          scale: 1.14,
          opacity: 0.45,
          duration: 1.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          transformOrigin: "center center",
        });
      }
    },
    {
      scope: pageRef,
      dependencies: [wishlistEntries.length, loading, error],
      revertOnUpdate: true,
    },
  );

  const handleRemoveFromWishlist = (savedItem: WishlistItem) => {
    removeWishlistItem(savedItem.productId, savedItem.color, savedItem.size);

    const targetKey = normalizeVariantKey(
      savedItem.productId,
      savedItem.color,
      savedItem.size,
    );

    setWishlistEntries((previousEntries) =>
      previousEntries.filter(
        (entry) =>
          normalizeVariantKey(
            entry.savedItem.productId,
            entry.savedItem.color,
            entry.savedItem.size,
          ) !== targetKey,
      ),
    );
  };

  const handleRetry = () => {
    void loadWishlist(true);
  };

  if (loading) {
    return (
      <main className="wishlist-page wishlist-page--state">
        <Container size="wide">
          <div className="wishlist-state-card" role="status" aria-live="polite">
            <span className="wishlist-eyebrow">
              <FiHeart aria-hidden="true" />
              YOUR SAVED EDIT
            </span>
            <LoadingSpinner label="Gathering your saved pieces..." />
          </div>
        </Container>
      </main>
    );
  }

  if (error) {
    return (
      <main className="wishlist-page wishlist-page--state">
        <Container size="wide">
          <div className="wishlist-state-card" role="alert">
            <span className="wishlist-state-icon wishlist-state-icon--error">
              <FiHeart aria-hidden="true" />
            </span>

            <span className="wishlist-eyebrow">A LITTLE INTERRUPTION</span>

            <h1>We couldn&apos;t load your wishlist.</h1>

            <p className="wishlist-state-description">{error}</p>

            <button
              type="button"
              className="wishlist-primary-button"
              onClick={handleRetry}
            >
              <FiRefreshCw aria-hidden="true" />
              Try again
            </button>
          </div>
        </Container>
      </main>
    );
  }

  return (
    <main className="wishlist-page" ref={pageRef}>
      <Container size="wide">
        <section className="wishlist-shell" aria-labelledby="wishlist-title">
          <header className="wishlist-header">
            <div className="wishlist-intro">
              <span className="wishlist-eyebrow">
                <FiHeart aria-hidden="true" />
                YOUR PERSONAL COLLECTION
              </span>

              <h1 id="wishlist-title">
                Pieces worth <span>keeping.</span>
              </h1>

              <p className="wishlist-description">
                A considered collection of styles you love. Your favourite
                finds, all in one place.
              </p>
            </div>

            <div className="wishlist-summary" aria-live="polite">
              <span className="wishlist-summary-label">SAVED PIECES</span>
              <strong className="wishlist-summary-count">
                {String(wishlistEntries.length).padStart(2, "0")}
              </strong>
              <span className="wishlist-summary-caption">
                {wishlistEntries.length === 1 ? "piece" : "pieces"} in your edit
              </span>
            </div>
          </header>

          <div className="wishlist-toolbar">
            <div className="wishlist-toolbar-heading">
              <span className="wishlist-toolbar-title">Your wishlist</span>
              <span className="wishlist-toolbar-divider" aria-hidden="true" />
              <span className="wishlist-toolbar-count">
                {wishlistEntries.length}{" "}
                {wishlistEntries.length === 1 ? "item" : "items"}
              </span>
            </div>

            <Link href="/explore" className="wishlist-continue-link">
              Discover more
              <FiArrowUpRight aria-hidden="true" />
            </Link>
          </div>

          {wishlistEntries.length === 0 ? (
            <section
              className="wishlist-empty"
              aria-labelledby="wishlist-empty-title"
            >
              <div className="wishlist-empty-art" aria-hidden="true">
                <div className="wishlist-empty-ring wishlist-empty-ring--outer" />
                <div className="wishlist-empty-ring wishlist-empty-ring--inner" />
                <span className="wishlist-empty-heart">
                  <FiHeart />
                </span>
              </div>

              <span className="wishlist-eyebrow">
                A SPACE FOR YOUR FAVOURITES
              </span>

              <h2 id="wishlist-empty-title">
                Your next favourite is <span>out there.</span>
              </h2>

              <p>
                Save the pieces that catch your eye and they will be waiting
                here whenever you return.
              </p>

              <Link href="/explore" className="wishlist-primary-button">
                <FiShoppingBag aria-hidden="true" />
                Explore the collection
                <FiArrowRight aria-hidden="true" />
              </Link>
            </section>
          ) : (
            <section className="wishlist-grid" aria-label="Your saved products">
              {wishlistEntries.map(
                ({ product, savedItem, displayImage }, index) => {
                  const itemKey = normalizeVariantKey(
                    String(product._id),
                    savedItem.color,
                    savedItem.size,
                  );

                  const variantSummary = getVariantSummary(savedItem);

                  const productHref = `/explore/${product._id}?color=${encodeURIComponent(
                    savedItem.color ?? "",
                  )}&size=${encodeURIComponent(savedItem.size ?? "")}`;

                  return (
                    <article
                      key={itemKey}
                      className="wishlist-card"
                      aria-label={product.name}
                    >
                      <Link
                        href={productHref}
                        className="wishlist-card-image-link"
                        aria-label={`View ${product.name}`}
                      >
                        <div className="wishlist-image-wrap">
                          <Image
                            src={displayImage}
                            alt={
                              savedItem.color
                                ? `${product.name} in ${savedItem.color}`
                                : product.name
                            }
                            width={600}
                            height={760}
                            sizes="(max-width: 640px) 48vw, (max-width: 1024px) 32vw, 25vw"
                            className="wishlist-product-image"
                          />

                          <span className="wishlist-image-index">
                            {String(index + 1).padStart(2, "0")}
                          </span>

                          <span className="wishlist-image-view">
                            View piece
                            <FiArrowUpRight aria-hidden="true" />
                          </span>
                        </div>
                      </Link>

                      <div className="wishlist-card-content">
                        <div className="wishlist-card-heading">
                          <div className="wishlist-card-title-group">
                            <span className="wishlist-product-category">
                              {product.category}
                            </span>

                            <h2>
                              <Link href={productHref}>{product.name}</Link>
                            </h2>
                          </div>

                          <span className="wishlist-product-price">
                            ₹{product.price.toLocaleString("en-IN")}
                          </span>
                        </div>

                        {variantSummary.length > 0 && (
                          <div
                            className="wishlist-variant-list"
                            aria-label="Selected product options"
                          >
                            {variantSummary.map((summary) => (
                              <span
                                className="wishlist-variant-chip"
                                key={summary}
                              >
                                {summary}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="wishlist-card-footer">
                          <Link
                            href={productHref}
                            className="wishlist-view-link"
                          >
                            View product
                            <FiArrowUpRight aria-hidden="true" />
                          </Link>

                          <button
                            type="button"
                            className="wishlist-remove-button"
                            onClick={() => handleRemoveFromWishlist(savedItem)}
                            aria-label={`Remove ${product.name} from wishlist`}
                          >
                            <FiTrash2 aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                },
              )}
            </section>
          )}

          {wishlistEntries.length > 0 && (
            <footer className="wishlist-bottom-note">
              <span className="wishlist-bottom-note-icon">
                <FiHeart aria-hidden="true" />
              </span>
              <p>
                Good style is worth remembering. Keep exploring until you find
                the piece that feels just right.
              </p>
              <Link href="/explore" aria-label="Continue exploring products">
                Explore
                <FiArrowUpRight aria-hidden="true" />
              </Link>
            </footer>
          )}
        </section>
      </Container>
    </main>
  );
}
