"use client";

import { use, useState, Suspense, useEffect, useMemo } from "react";
import Image from "next/image";
import { useSearchParams, useRouter } from "next/navigation";

import type { Product } from "@/types/product";
import ProductNotFound from "@/components/explore/ProductNotFound";
import ProductVariantSelector from "@/components/explore/ProductVariantSelector";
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
import TryCombinationsSection from "@/components/explore/TryCombinationsSection";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import BackButton from "@/components/ui/BackButton";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

// Only surface stock badges when inventory is scarce or sold out
const LOW_STOCK_THRESHOLD = 2;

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

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isNotFound, setIsNotFound] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [stockError, setStockError] = useState("");

  const isValidProductId = /^[0-9a-fA-F]{24}$/.test(id);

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

        setProduct(result.data);
        recordVisitedProduct(result.data);

        const options = getProductColorOptions(result.data);
        const requestedColor = new URLSearchParams(window.location.search).get(
          "color",
        );
        const matchedColor =
          matchColorOption(options, requestedColor) ?? options[0] ?? null;

        setSelectedColor(matchedColor);
        setSelectedSize(result.data.sizes?.[0] ?? null);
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

  const activeImage = useMemo(() => {
    if (!product) return "";
    return getActiveProductMedia(product, selectedColor ?? undefined).image;
  }, [product, selectedColor]);

  const urlSelectedColor = useMemo(
    () => matchColorOption(colorOptions, colorFromUrl),
    [colorOptions, colorFromUrl],
  );

  useEffect(() => {
    if (urlSelectedColor) {
      setSelectedColor(urlSelectedColor);
    }
  }, [urlSelectedColor]);

  useEffect(() => {
    if (!product) return;
    const existingItem = getWishlistItem(
      product._id,
      selectedColor,
      selectedSize,
    );
    setIsWishlisted(Boolean(existingItem));
  }, [product, selectedColor, selectedSize]);

  useEffect(() => {
    setStockError("");
  }, [selectedColor, selectedSize]);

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

  const showStockNotice =
    tracksStock &&
    availableVariantStock !== null &&
    availableVariantStock <= LOW_STOCK_THRESHOLD;

  const variantLabel = [selectedColor, resolvedSize]
    .filter(Boolean)
    .join(" • ");

  const handleColorChange = (color: string) => {
    setSelectedColor(color);
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("color", color);
    router.replace(`/explore/${id}?${nextParams.toString()}`, {
      scroll: false,
    });
  };

  const handleToggleWishlist = () => {
    if (!product) return;
    const result = toggleWishlistVariant({
      productId: product._id,
      color: selectedColor,
      size: selectedSize,
    });
    setIsWishlisted(result.isWishlisted);
  };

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
    <main className="product-details-page">
      <BackButton href="/explore" label="Back to Explore" />

      <section className="product-details-container">
        <div className="product-details-image">
          <Image
            key={activeImage}
            src={activeImage}
            alt={
              selectedColor
                ? `${product.name} - ${selectedColor}`
                : product.name
            }
            width={600}
            height={700}
            loading="eager"
          />
        </div>

        <div className="product-details-info">
          <div className="product-details-meta">
            <span className="product-details-category">{product.category}</span>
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

          <p className="product-details-price">
            ₹{product.price.toLocaleString("en-IN")}
          </p>

          <p className="product-details-description">{product.description}</p>

          {showStockNotice && (
            <p
              className={`product-stock-status ${
                availableVariantStock <= 0 ? "out-of-stock" : "low-stock"
              }`}
            >
              {availableVariantStock <= 0
                ? `Out of stock${variantLabel ? ` for ${variantLabel}` : ""}`
                : `Only ${availableVariantStock} left${
                    variantLabel ? ` in ${variantLabel}` : ""
                  }`}
            </p>
          )}

          {stockError && (
            <p role="alert" className="product-stock-error">
              {stockError}
            </p>
          )}

          <ProductVariantSelector
            productId={product._id}
            sizes={product.sizes}
            colorOptions={colorOptions}
            selectedSize={selectedSize}
            selectedColor={selectedColor}
            addedToCart={addedToCart}
            isWishlisted={isWishlisted}
            onSelectSize={setSelectedSize}
            onSelectColor={handleColorChange}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
          />
        </div>
      </section>
      <TryCombinationsSection
        currentProduct={product}
        selectedColor={selectedColor}
      />
    </main>
  );
}
