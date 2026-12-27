"use client";

import { useMemo, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";

import type { ProductColorVariant } from "@/types/product";
import { getSwatchBackground } from "@/utils/colorSwatch";
import { gsap } from "@/lib/gsap";

interface ProductCardProps {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  gender?: string;
  colors?: string[];
  colorVariants?: ProductColorVariant[];
}

function normalizeImageUrl(url: string): string {
  return url.replace(/^http:\/\//i, "https://");
}

export default function ProductCard({
  id,
  name,
  category,
  gender = "Unisex",
  price,
  image,
  colors = [],
  colorVariants = [],
}: ProductCardProps) {
  const imageRef = useRef<HTMLImageElement>(null);

  const trimmedGender = gender.trim() || "Unisex";
  const normalizedGender = trimmedGender.toLowerCase().replace(/\s+/g, "-");

  const swatchOptions = useMemo(() => {
    if (colorVariants.length > 0) {
      return colorVariants.map((variant) => ({
        color: variant.color,
        image: variant.image ? normalizeImageUrl(variant.image) : "",
      }));
    }

    return colors.map((color) => ({
      color,
      image: "",
    }));
  }, [colorVariants, colors]);

  const [selectedColor, setSelectedColor] = useState<string | null>(
    swatchOptions[0]?.color ?? null,
  );

  const activeImage = useMemo(() => {
    if (selectedColor) {
      const matched = swatchOptions.find(
        (item) => item.color.toLowerCase() === selectedColor.toLowerCase(),
      );

      if (matched?.image) {
        return matched.image;
      }
    }

    return normalizeImageUrl(swatchOptions[0]?.image || image);
  }, [selectedColor, swatchOptions, image]);

  const productHref = selectedColor
    ? `/explore/${id}?color=${encodeURIComponent(selectedColor)}`
    : `/explore/${id}`;

  const handleImageEnter = () => {
    if (!imageRef.current) return;

    gsap.to(imageRef.current, {
      scale: 1.045,
      duration: 0.65,
      ease: "power3.out",
      overwrite: true,
    });
  };

  const handleImageLeave = () => {
    if (!imageRef.current) return;

    gsap.to(imageRef.current, {
      scale: 1,
      duration: 0.7,
      ease: "power3.out",
      overwrite: true,
    });
  };

  return (
    <article className="product-card">
      <div className="product-card-shell">
        <div
          className="product-card-media"
          onMouseEnter={handleImageEnter}
          onMouseLeave={handleImageLeave}
        >
          <Link
            href={productHref}
            className="product-card-link"
            aria-label={`View ${name}${selectedColor ? ` in ${selectedColor}` : ""}`}
          >
            <div className="product-card-image">
              <Image
                ref={imageRef}
                key={activeImage}
                src={activeImage}
                alt={selectedColor ? `${name} - ${selectedColor}` : name}
                width={500}
                height={620}
                loading="lazy"
              />

              <span className="product-card-category">{category}</span>

              <span
                className={`product-gender-badge product-gender-badge--${normalizedGender}`}
              >
                {trimmedGender}
              </span>

              <span className="product-card-view">
                View piece <span aria-hidden="true">↗</span>
              </span>
            </div>
          </Link>
        </div>

        <div className="product-card-details">
          <div className="product-card-title-row">
            <div>
              <span className="product-card-kicker">{category}</span>
              <h3>{name}</h3>
            </div>

            <p className="product-card-price">
              ₹{price.toLocaleString("en-IN")}
            </p>
          </div>

          {swatchOptions.length > 0 && (
            <div
              className="product-card-swatches"
              role="group"
              aria-label={`Available colors for ${name}`}
            >
              <span className="product-card-swatch-label">
                {selectedColor || "Available shades"}
              </span>

              <div className="product-card-swatch-list">
                {swatchOptions.slice(0, 5).map(({ color }) => {
                  const isSelected =
                    selectedColor?.toLowerCase() === color.toLowerCase();

                  return (
                    <button
                      key={color}
                      type="button"
                      className={`product-card-swatch ${
                        isSelected ? "selected" : ""
                      }`}
                      style={{
                        background: getSwatchBackground(color),
                      }}
                      title={color}
                      aria-label={`Preview ${color}`}
                      aria-pressed={isSelected}
                      onMouseEnter={() => setSelectedColor(color)}
                      onClick={() => setSelectedColor(color)}
                    />
                  );
                })}

                {swatchOptions.length > 5 && (
                  <span className="product-card-swatch-more">
                    +{swatchOptions.length - 5}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
