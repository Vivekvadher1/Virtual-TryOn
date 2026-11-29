"use client";

import { ProductColorVariant } from "@/types/product";
import { getSwatchBackground } from "@/utils/colorSwatch";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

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

  return (
    <article className="product-card">
      {/* Product Image and Category */}
      <Link href={productHref} className="product-card-link">
        <div className="product-card-image">
          <Image
            key={activeImage}
            src={activeImage}
            alt={selectedColor ? `${name} - ${selectedColor}` : name}
            width={400}
            height={500}
            loading="eager"
          />

          <span
            className={`product-gender-badge product-gender-badge--${normalizedGender}`}
          >
            {trimmedGender}
          </span>
          <span className="product-card-category">{category}</span>
        </div>

        {/* Product Information */}
        <div className="product-card-details">
          <h3>{name}</h3>

          <p className="product-card-price">₹{price.toLocaleString("en-IN")}</p>
        </div>
      </Link>

      {/* Interactive Color Swatches */}
      {swatchOptions.length > 0 && (
        <div
          className="product-card-swatches"
          role="group"
          aria-label={`Available colors for ${name}`}
        >
          {swatchOptions.slice(0, 5).map(({ color }) => {
            const isSelected =
              selectedColor?.toLowerCase() === color.toLowerCase();
            return (
              <button
                key={color}
                type="button"
                className={`product-card-swatch ${isSelected ? "selected" : ""}`}
                style={{ background: getSwatchBackground(color) }}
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
      )}

    </article>
  );
}
