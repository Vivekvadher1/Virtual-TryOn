"use client";

import { use, useState, Suspense, useEffect, useMemo, useRef } from "react";

import Image from "next/image";
import { useSearchParams, useRouter } from "next/navigation";

import type { Product } from "@/types/product";

import ProductNotFound from "@/components/explore/ProductNotFound";
import ProductVariantSelector from "@/components/explore/ProductVariantSelector";
import TryCombinationsSection from "@/components/explore/TryCombinationsSection";

import LoadingSpinner from "@/components/ui/LoadingSpinner";
import BackButton from "@/components/ui/BackButton";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/ui/Reveal";

import { getWishlistItem, toggleWishlistVariant } from "@/utils/wishlist";

import {
  getActiveProductMedia,
  getProductColorOptions,
  matchColorOption,
} from "@/utils/productVariants";

import {
  getVariantStockCount,
  hasTrackedVariantStock,
} from "@/utils/variantStock";

import { useCart } from "@/context/CartContext";
import { recordVisitedProduct } from "@/utils/recentlyViewed";

import { gsap } from "@/lib/gsap";
import { useGSAP } from "@gsap/react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

interface ProductDetailsPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function ProductDetailsPage({
  params,
}: ProductDetailsPageProps) {
  return (
    <Suspense fallback={<LoadingSpinner label="Loading product details..." />}>
      <ProductDetails params={params} />
    </Suspense>
  );
}

function ProductDetails({ params }: ProductDetailsPageProps) {
  const { id } = use(params);

  const router = useRouter();
  const searchParams = useSearchParams();
  const colorFromUrl = searchParams.get("color");

  const { addToCart } = useCart();

  const detailsRef = useRef<HTMLElement>(null);

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isNotFound, setIsNotFound] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColorState, setSelectedColor] = useState<string | null>(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [stockError, setStockError] = useState("");

  const isValidProductId = /^[0-9a-fA-F]{24}$/.test(id);

  // Fetch product details.
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");
        setStockError("");
        setProduct(null);
        setIsNotFound(false);

        if (!isValidProductId) {
          setIsNotFound(true);
          return;
        }

        const response = await fetch(`${API_BASE}/api/products/${id}`);

        if (!response.ok) {
          if (response.status === 404) {
            setIsNotFound(true);
            return;
          }

          throw new Error("Failed to fetch product details.");
        }

        const result: { success: boolean; data: Product } =
          await response.json();

        if (!result.success) {
          throw new Error("Unable to load product details.");
        }

        const fetchedProduct = result.data;

        setProduct(fetchedProduct);
        recordVisitedProduct(fetchedProduct);

        const options = getProductColorOptions(fetchedProduct);

        const requestedColor = new URLSearchParams(window.location.search).get(
          "color",
        );

        const matchedColor =
          matchColorOption(options, requestedColor) ?? options[0] ?? null;

        const initialSize = fetchedProduct.sizes?.[0] ?? null;

        setSelectedColor(matchedColor);
        setSelectedSize(initialSize);

        // Initialize wishlist status for the loaded product variant.
        const existingItem = getWishlistItem(
          fetchedProduct._id,
          matchedColor,
          initialSize,
        );

        setIsWishlisted(Boolean(existingItem));
      } catch (err) {
        console.error("Product fetching error:", err);

        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id, isValidProductId]);

  const colorOptions = useMemo(
    () => getProductColorOptions(product),
    [product],
  );

  // Resolve the selected color from the URL when a valid URL color exists.
  // This avoids synchronizing derived URL state through a useEffect.
  const urlSelectedColor = useMemo(
    () => matchColorOption(colorOptions, colorFromUrl),
    [colorOptions, colorFromUrl],
  );

  const selectedColor = urlSelectedColor ?? selectedColorState;

  const activeImage = useMemo(() => {
    if (!product) return "";

    return getActiveProductMedia(product, selectedColor ?? undefined).image;
  }, [product, selectedColor]);

  const tracksStock = useMemo(() => hasTrackedVariantStock(product), [product]);

  const resolvedSize = useMemo(() => {
    if (selectedSize) return selectedSize;

    return product?.sizes?.[0] ?? "";
  }, [selectedSize, product]);

  const availableVariantStock = useMemo(() => {
    if (!product || !tracksStock) return null;

    return getVariantStockCount(product, selectedColor, resolvedSize || null);
  }, [product, tracksStock, selectedColor, resolvedSize]);

  const isOutOfStock =
    tracksStock && availableVariantStock !== null && availableVariantStock <= 0;

  // Handle color selection and keep the URL synchronized.
  const handleColorChange = (color: string) => {
    setSelectedColor(color);
    setStockError("");

    if (product) {
      const existingItem = getWishlistItem(product._id, color, selectedSize);

      setIsWishlisted(Boolean(existingItem));
    }

    const nextParams = new URLSearchParams(searchParams.toString());

    nextParams.set("color", color);

    router.replace(`/explore/${id}?${nextParams.toString()}`, {
      scroll: false,
    });
  };

  // Handle size selection and refresh wishlist status.
  const handleSizeChange = (size: string) => {
    setSelectedSize(size);
    setStockError("");

    if (product) {
      const existingItem = getWishlistItem(product._id, selectedColor, size);

      setIsWishlisted(Boolean(existingItem));
    }
  };

  // Toggle wishlist for the currently selected variant.
  const handleToggleWishlist = () => {
    if (!product) return;

    const result = toggleWishlistVariant({
      productId: product._id,
      color: selectedColor,
      size: selectedSize,
    });

    setIsWishlisted(result.isWishlisted);
  };

  // Add the selected variant to the cart.
  const handleAddToCart = async () => {
    if (!product) return;

    if (isOutOfStock) {
      setStockError(
        "This color and size combination is currently out of stock.",
      );

      return;
    }

    setStockError("");

    await addToCart(
      {
        productId: product._id,
        productName: product.name,
        color: selectedColor ?? "",
        size: resolvedSize,
        price: product.price,
        imageUrl: activeImage,
      },
      1,
    );

    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 1500);
  };

  // Animate the product image when its source changes.
  useGSAP(
    () => {
      const image = detailsRef.current?.querySelector(
        ".product-details-image img",
      );

      if (!image) return;

      gsap.fromTo(
        image,
        {
          opacity: 0.4,
          scale: 0.985,
        },
        {
          opacity: 1,
          scale: 1,
          duration: 0.65,
          ease: "power3.out",
        },
      );
    },
    {
      scope: detailsRef,
      dependencies: [activeImage],
    },
  );

  if (loading) {
    return (
      <main className="product-not-found">
        <LoadingSpinner label="Loading product details..." />
      </main>
    );
  }

  if (isNotFound) {
    return <ProductNotFound />;
  }

  if (error || !product) {
    return (
      <main className="product-not-found">
        <h1>{error ? "Unable to Load Product" : "Product Not Found"}</h1>
        <p>{error || "Sorry, we couldn't find this product."}</p>
        <BackButton href="/explore" label="Back to Explore" />
      </main>
    );
  }

  return (
    <main className="product-details-page" ref={detailsRef}>
      <Container>
        <div className="product-details-topbar">
          <BackButton href="/explore" label="Back to Explore" />

          <span className="product-details-breadcrumb">
            COLLECTION / {product.category.toUpperCase()}
          </span>
        </div>

        <section className="product-details-container">
          {/* Product image */}
          <div className="product-details-media-reveal">
            <Reveal>
              <div className="product-details-image">
                <div className="product-image-index">
                  PRODUCT / {product.category.toUpperCase()}
                </div>

                <Image
                  key={activeImage}
                  src={activeImage}
                  alt={
                    selectedColor
                      ? `${product.name} - ${selectedColor}`
                      : product.name
                  }
                  width={800}
                  height={1000}
                  loading="eager"
                  priority
                />

                <span className="product-image-caption">
                  {selectedColor || "Selected piece"}
                </span>
              </div>
            </Reveal>
          </div>

          {/* Product information */}
          <Reveal delay={0.12}>
            <div className="product-details-info">
              <div className="product-details-meta">
                <span className="product-details-category">
                  {product.category}
                </span>

                {product.gender && (
                  <span
                    className={`product-details-gender product-details-gender--${product.gender
                      .trim()
                      .toLowerCase()
                      .replace(/\s+/g, "-")}`}
                  >
                    {product.gender}
                  </span>
                )}
              </div>

              <h1>{product.name}</h1>

              <div className="product-details-price-row">
                <p className="product-details-price">
                  ₹{product.price.toLocaleString("en-IN")}
                </p>

                <span className="product-price-caption">
                  Inclusive of all prices
                </span>
              </div>

              <div className="product-details-divider" />

              <div className="product-description-block">
                <span className="product-information-label">THE DETAILS</span>

                <p className="product-details-description">
                  {product.description}
                </p>
              </div>

              {stockError && (
                <p role="alert" className="product-stock-error">
                  {stockError}
                </p>
              )}

              <div className="product-variant-panel">
                <ProductVariantSelector
                  productId={product._id}
                  sizes={product.sizes}
                  colorOptions={colorOptions}
                  selectedSize={selectedSize}
                  selectedColor={selectedColor}
                  addedToCart={addedToCart}
                  isWishlisted={isWishlisted}
                  onSelectSize={handleSizeChange}
                  onSelectColor={handleColorChange}
                  onAddToCart={handleAddToCart}
                  onToggleWishlist={handleToggleWishlist}
                  variantStock={product.variantStock}
                />
              </div>

              <div className="product-details-assurance">
                <span>Virtual try-on available</span>
                <span>Choose your preferred variant</span>
              </div>
            </div>
          </Reveal>
        </section>

        <section className="product-details-aftercare">
          <SectionHeading
            eyebrow="MAKE IT YOURS"
            title="Style it before you wear it."
            description="Explore the selected piece and discover complementary styles for a more complete look."
            align="center"
          />
        </section>


        <TryCombinationsSection
          currentProduct={product}
          selectedColor={selectedColor}
        />
      </Container>
    </main>
  );
}
