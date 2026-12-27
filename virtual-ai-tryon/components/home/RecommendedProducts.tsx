"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { ProductsApiResponse } from "@/types/product";
import { getSwatchBackground } from "@/utils/colorSwatch";
import {
  getRecommendedProducts,
  type RecommendedProductItem,
} from "@/utils/recentlyViewed";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

function normalizeImageUrl(url: string): string {
  return url.replace(/^http:\/\//i, "https://");
}

function RecommendedSplitCard({ product, reason }: RecommendedProductItem) {
  const swatches =
    product.colorVariants && product.colorVariants.length > 0
      ? product.colorVariants.map((variant) => ({
          color: variant.color,
          image: variant.image ? normalizeImageUrl(variant.image) : "",
        }))
      : (product.colors ?? []).map((color) => ({
          color,
          image: "",
        }));

  const [selectedColor, setSelectedColor] = useState<string | null>(
    swatches[0]?.color ?? null,
  );

  const activeImage = (() => {
    if (selectedColor) {
      const matched = swatches.find(
        (swatch) => swatch.color.toLowerCase() === selectedColor.toLowerCase(),
      );

      if (matched?.image) {
        return matched.image;
      }
    }

    return normalizeImageUrl(swatches[0]?.image || product.image);
  })();

  const detailsHref = selectedColor
    ? `/explore/${product._id}?color=${encodeURIComponent(selectedColor)}`
    : `/explore/${product._id}`;

  const tryOnHref = selectedColor
    ? `/explore/try-on?productId=${product._id}&color=${encodeURIComponent(selectedColor)}`
    : `/explore/try-on?productId=${product._id}`;

  return (
    <article className="rec-split-card">
      <Link
        href={detailsHref}
        className="rec-split-media"
        aria-label={`View ${product.name}`}
      >
        <Image
          src={activeImage}
          alt={
            selectedColor ? `${product.name} in ${selectedColor}` : product.name
          }
          width={440}
          height={520}
          className="rec-split-img"
          sizes="(max-width: 540px) 38vw, (max-width: 900px) 35vw, 20vw"
        />

        <span className="rec-image-view-label">View piece</span>
      </Link>

      <div className="rec-split-body">
        <div className="rec-split-top">
          <div className="rec-split-tags">
            <span className="rec-split-category">{product.category}</span>

            {product.gender && (
              <span className="rec-split-gender">{product.gender}</span>
            )}
          </div>

          <Link href={detailsHref} className="rec-split-title">
            <h3>{product.name}</h3>
          </Link>

          <p className="rec-split-price">
            ₹{product.price.toLocaleString("en-IN")}
          </p>

          {swatches.length > 0 && (
            <div className="rec-color-selector">
              <span className="rec-color-caption">
                Available colours
                {selectedColor && (
                  <span className="rec-selected-color">{selectedColor}</span>
                )}
              </span>

              <div
                className="rec-split-swatches"
                role="group"
                aria-label={`Choose a colour for ${product.name}`}
              >
                {swatches.slice(0, 5).map(({ color }) => {
                  const active =
                    selectedColor?.toLowerCase() === color.toLowerCase();

                  return (
                    <button
                      key={color}
                      type="button"
                      className={`rec-swatch-btn ${
                        active ? "is-selected" : ""
                      }`}
                      style={{
                        background: getSwatchBackground(color),
                      }}
                      title={color}
                      aria-label={`Select ${color}`}
                      aria-pressed={active}
                      onClick={() => setSelectedColor(color)}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <p className="rec-split-note">
          <span className="rec-note-mark" aria-hidden="true">
            ✦
          </span>
          <span>{reason}</span>
        </p>

        <div className="rec-split-actions">
          <Link href={detailsHref} className="rec-btn-secondary">
            View Details
          </Link>

          <Link href={tryOnHref} className="rec-btn-primary">
            Try On
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

function RecommendedSkeleton() {
  return (
    <div className="recommended-grid" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div className="rec-skeleton-card" key={index}>
          <div className="rec-skeleton-media" />

          <div className="rec-skeleton-content">
            <span className="rec-skeleton-line rec-skeleton-short" />
            <span className="rec-skeleton-line rec-skeleton-title" />
            <span className="rec-skeleton-line rec-skeleton-price" />
            <span className="rec-skeleton-line rec-skeleton-colours" />
            <span className="rec-skeleton-line rec-skeleton-note" />
            <div className="rec-skeleton-actions">
              <span />
              <span />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function RecommendedProducts() {
  const [items, setItems] = useState<RecommendedProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchRecommended = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_BASE}/api/products`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const result: ProductsApiResponse = await response.json();

        if (!result.success) {
          throw new Error("Unable to load products");
        }

        setItems(getRecommendedProducts(result.data, 4));
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        console.error("Recommended products error:", err);
        setError("We couldn't load your recommendations right now.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchRecommended();

    return () => controller.abort();
  }, [retryCount]);

  return (
    <section
      className="recommended-section"
      aria-labelledby="recommended-heading"
      aria-busy={loading}
    >
      <div className="recommended-shell">
        <div className="recommended-header">
          <div className="recommended-heading-copy">
            <span className="recommended-label">CURATED FOR YOU</span>

            <h2 id="recommended-heading">
              Pieces worth <span>discovering.</span>
            </h2>

            <p>
              Explore styles selected around the pieces you have been viewing.
              Find something new to make your own.
            </p>
          </div>

          <Link href="/explore" className="recommended-view-all">
            Explore collection
            <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {loading ? (
          <RecommendedSkeleton />
        ) : error ? (
          <div className="recommended-state" role="alert">
            <span className="recommended-state-mark" aria-hidden="true">
              !
            </span>

            <h3>Recommendations unavailable</h3>

            <p>{error}</p>

            <button
              type="button"
              className="recommended-retry"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Try again
              <span aria-hidden="true">↻</span>
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="recommended-state" role="status">
            <span className="recommended-state-mark" aria-hidden="true">
              ✦
            </span>

            <h3>Your next favourite piece is waiting.</h3>

            <p>
              Explore the collection to discover clothing that matches your
              style.
            </p>

            <Link href="/explore" className="recommended-retry">
              Browse collection
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        ) : (
          <div className="recommended-grid">
            {items.map((item) => (
              <RecommendedSplitCard key={item.product._id} {...item} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
