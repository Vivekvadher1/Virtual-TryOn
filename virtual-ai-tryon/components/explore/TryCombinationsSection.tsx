"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Product, ProductsApiResponse } from "@/types/product";
import {
  getCombinationProducts,
  type CombinationItem,
} from "@/utils/productCombinations";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

function normalizeImageUrl(url: string): string {
  return url.replace(/^http:\/\//i, "https://");
}

interface TryCombinationsSectionProps {
  currentProduct: Product;
  selectedColor: string | null;
}

export default function TryCombinationsSection({
  currentProduct,
  selectedColor,
}: TryCombinationsSectionProps) {
  const [combinations, setCombinations] = useState<CombinationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const loadCombinations = async () => {
      try {
        setLoading(true);

        const response = await fetch(`${API_BASE}/api/products`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to load combinations");
        }

        const result: ProductsApiResponse = await response.json();

        if (!result.success) {
          throw new Error("Unable to fetch catalog");
        }

        setCombinations(
          getCombinationProducts(currentProduct, result.data, 3, selectedColor),
        );
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        console.error("Combinations error:", err);
        setCombinations([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadCombinations();

    return () => controller.abort();
  }, [currentProduct, selectedColor]);

  if (loading) {
    return (
      <section
        className="try-combinations-section"
        aria-label="Try these combinations"
      >
        <div className="try-combinations-header">
          <span className="try-combinations-label">STYLE PAIRING</span>
          <h2>Try These Combinations</h2>
          <p>Finding pieces that go well with {currentProduct.name}...</p>
        </div>
      </section>
    );
  }

  if (combinations.length === 0) return null;

  return (
    <section
      className="try-combinations-section"
      aria-label="Try these combinations"
    >
      <div className="try-combinations-header">
        <span className="try-combinations-label">STYLE PAIRING</span>
        <h2>Try These Combinations</h2>
        <p>
          Pieces that pair naturally with {currentProduct.name}
          {selectedColor ? ` in ${selectedColor}` : ""}.
        </p>
      </div>

      <div className="try-combinations-grid">
        {combinations.map(({ product: combo, note, matchedColor }) => {
          const matchedVariant = matchedColor
            ? combo.colorVariants?.find(
                (variant) =>
                  variant.color.trim().toLowerCase() ===
                  matchedColor.trim().toLowerCase(),
              )
            : undefined;

          const defaultColor =
            matchedColor ||
            combo.colorVariants?.[0]?.color ||
            combo.colors?.[0];

          const comboImage = normalizeImageUrl(
            matchedVariant?.image ||
              combo.colorVariants?.[0]?.image ||
              combo.image,
          );

          const detailsHref = defaultColor
            ? `/explore/${combo._id}?color=${encodeURIComponent(defaultColor)}`
            : `/explore/${combo._id}`;

          return (
            <Link key={combo._id} href={detailsHref} className="try-combo-card">
              <div className="try-combo-media">
                <span className="try-combo-badge">{combo.category}</span>

                <Image
                  src={comboImage}
                  alt={`${combo.name}${matchedColor ? ` - ${matchedColor}` : ""}`}
                  width={340}
                  height={360}
                  className="try-combo-img"
                />
              </div>

              <div className="try-combo-body">
                <h3 className="try-combo-title">{combo.name}</h3>

                <div className="try-combo-meta-row">
                  <span className="try-combo-price">
                    ₹{combo.price.toLocaleString("en-IN")}
                  </span>

                  <span className="try-combo-note" title={note}>
                    <span className="try-combo-note-icon" aria-hidden="true">
                      ✦
                    </span>
                    <span className="try-combo-note-text">{note}</span>
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
