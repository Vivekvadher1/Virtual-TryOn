"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Product, ProductsApiResponse } from "@/types/product";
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

function RecommendedSplitCard({
  product,
  reason,
}: RecommendedProductItem) {
  const swatches =
    product.colorVariants && product.colorVariants.length > 0
      ? product.colorVariants.map((v) => ({
          color: v.color,
          image: v.image ? normalizeImageUrl(v.image) : "",
        }))
      : (product.colors ?? []).map((color) => ({ color, image: "" }));

  const [selectedColor, setSelectedColor] = useState<string | null>(
    swatches[0]?.color ?? null,
  );

  const activeImage = (() => {
    if (selectedColor) {
      const matched = swatches.find(
        (s) => s.color.toLowerCase() === selectedColor.toLowerCase(),
      );
      if (matched?.image) return matched.image;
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
      <Link href={detailsHref} className="rec-split-media">
        <Image
          src={activeImage}
          alt={selectedColor ? `${product.name} - ${selectedColor}` : product.name}
          width={220}
          height={260}
          className="rec-split-img"
        />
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
            <div
              className="rec-split-swatches"
              role="group"
              aria-label={`Colors for ${product.name}`}
            >
              {swatches.slice(0, 5).map(({ color }) => {
                const active =
                  selectedColor?.toLowerCase() === color.toLowerCase();
                return (
                  <button
                    key={color}
                    type="button"
                    className={`rec-swatch-btn ${active ? "is-selected" : ""}`}
                    style={{ background: getSwatchBackground(color) }}
                    title={color}
                    aria-label={`Preview ${color}`}
                    aria-pressed={active}
                    onClick={() => setSelectedColor(color)}
                  />
                );
              })}
            </div>
          )}
        </div>

        <p className="rec-split-note">
          <span>✦</span> {reason}
        </p>

        <div className="rec-split-actions">
          <Link href={detailsHref} className="rec-btn-secondary">
            View Piece
          </Link>
          <Link href={tryOnHref} className="rec-btn-primary">
            Try On
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function RecommendedProducts() {
  const [items, setItems] = useState<RecommendedProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchRecommended = async () => {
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
        if (err instanceof Error && err.name === "AbortError") return;
        console.error("Recommended products error:", err);
        setError("Unable to load recommended products.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchRecommended();
    return () => controller.abort();
  }, []);

  return (
    <section className="recommended-section" aria-label="Recommended for you">
      <div className="recommended-shell">
        <div className="recommended-header">
          <span className="recommended-label">FOR YOU</span>
          <h2>Recommended Products</h2>
          <p>Picked based on the products you have visited.</p>
        </div>

        {loading ? (
          <p className="recommended-status">Loading recommendations...</p>
        ) : error ? (
          <p className="recommended-status">{error}</p>
        ) : items.length === 0 ? (
          <p className="recommended-status">
            No recommendations available right now.
          </p>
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