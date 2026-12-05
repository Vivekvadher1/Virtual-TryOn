"use client";

import { use, useState, Suspense, useEffect, useMemo } from "react";

import Image from "next/image";
import Link from "next/link";

import type { Product } from "@/types/product";
import ProductNotFound from "@/components/explore/ProductNotFound";
import { getSwatchBackground } from "@/utils/colorSwatch";
import { getWishlistItem, toggleWishlistVariant } from "@/utils/wishlist";
import { useSearchParams, useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";

interface ProductDetailsPageProps {
  params: Promise<{
    id: string;
  }>;
}

// Main page
export default function ProductDetailsPage({
  params,
}: ProductDetailsPageProps) {
  return (
    <Suspense fallback={<p>Loading product details...</p>}>
      <ProductDetails params={params} />
    </Suspense>
  );
}

// Product details component
function ProductDetails({ params }: ProductDetailsPageProps) {
  // Unwrap the params Promise
  const { id } = use(params);

  // Used to update the product URL when the selected color changes.
  const router = useRouter();

  // Read the selected color from the product URL.
  const searchParams = useSearchParams();
  const colorFromUrl = searchParams.get("color");

  // Access cart actions from CartContext
  const { addToCart } = useCart();

  // Stores the product received from the backend.
  const [product, setProduct] = useState<Product | null>(null);

  // Tracks whether the product is being fetched.
  const [loading, setLoading] = useState(true);

  // Stores any API fetching error.
  const [error, setError] = useState("");

  // Tracks whether the requested product does not exist.
  const [isNotFound, setIsNotFound] = useState(false);

  // Store the selected size
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  // Store the color selected by the customer.
  const [selectedColor, setSelectedColor] = useState<string | null>(null);

  // Track whether the current product is in the wishlist.
  const [isWishlisted, setIsWishlisted] = useState(false);

  // Shows brief confirmation feedback after clicking Add to Cart
  const [addedToCart, setAddedToCart] = useState(false);

  // Checks whether the provided ID is a valid MongoDB ObjectId.
  const isValidProductId = /^[0-9a-fA-F]{24}$/.test(id);

  // Fetches the selected product from the backend.
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        // Reset previous product states.
        setProduct(null);
        setIsNotFound(false);

        // Stop fetching if the product ID is invalid.
        if (!isValidProductId) {
          setIsNotFound(true);
          setLoading(false);
          return;
        }

        // Request the selected product using its MongoDB ID.
        const response = await fetch(
          `http://localhost:5000/api/products/${id}`,
        );

        // Handle unsuccessful API responses.
        if (!response.ok) {
          if (response.status === 404) {
            setIsNotFound(true);
            return;
          }

          throw new Error("Failed to fetch product details.");
        }

        // Convert the API response into JSON.
        const result: { success: boolean; data: Product } =
          await response.json();

        // Check the backend response.
        if (!result.success) {
          throw new Error("Unable to load product details.");
        }

        // Store the selected product.
        setProduct(result.data);

        // Default to the first available variant or color so an active image & color are always ready.
        const defaultColor =
          result.data.colorVariants?.[0]?.color ??
          result.data.colors?.[0] ??
          null;

        const requestedColor = new URLSearchParams(window.location.search).get(
          "color",
        );

        const matchingColor =
          result.data.colorVariants?.find(
            (variant) =>
              variant.color.toLowerCase() ===
              (requestedColor ?? "").trim().toLowerCase(),
          )?.color ??
          result.data.colors?.find(
            (color) =>
              color.toLowerCase() ===
              (requestedColor ?? "").trim().toLowerCase(),
          ) ??
          defaultColor;

        setSelectedColor(matchingColor);
      } catch (err) {
        console.error("Product fetching error:", err);

        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id, isValidProductId]);

  // Resolve available color names from colorVariants first, falling back to product.colors.
  const colorOptions = useMemo(() => {
    if (!product) return [];
    if (product.colorVariants && product.colorVariants.length > 0) {
      return product.colorVariants.map((variant) => variant.color);
    }
    return product.colors ?? [];
  }, [product]);

  // Resolve the active image for the selected color.
  const activeImage = useMemo(() => {
    if (!product) return "";

    if (selectedColor && product.colorVariants?.length) {
      const matchedVariant = product.colorVariants.find(
        (variant) =>
          variant.color.toLowerCase() === selectedColor.toLowerCase(),
      );
      if (matchedVariant?.image) {
        return matchedVariant.image;
      }
    }

    return product.colorVariants?.[0]?.image || product.image;
  }, [product, selectedColor]);

  // Find the matching color from the URL, ignoring letter case.
  const urlSelectedColor =
    colorOptions.find(
      (color) =>
        color.toLowerCase() === (colorFromUrl ?? "").trim().toLowerCase(),
    ) ?? null;

  // Restore the selected color whenever the URL color changes.
  useEffect(() => {
    if (urlSelectedColor) {
      setSelectedColor(urlSelectedColor);
    }
  }, [urlSelectedColor]);

  // Updates the selected color and synchronizes it with the URL.
  const handleColorChange = (color: string) => {
    setSelectedColor(color);

    const params = new URLSearchParams(searchParams.toString());

    params.set("color", color);

    router.replace(`/explore/${id}?${params.toString()}`, {
      scroll: false,
    });
  };

  // Check whether the current product is already in the wishlist.
  useEffect(() => {
    if (!product) return;

    const existingItem = getWishlistItem(
      product._id,
      selectedColor,
      selectedSize,
    );

    setIsWishlisted(Boolean(existingItem));
  }, [product, selectedColor, selectedSize]);

  // Add or remove the current product from the wishlist.
  const toggleWishlist = () => {
    if (!product) return;

    const result = toggleWishlistVariant({
      productId: product._id,
      color: selectedColor,
      size: selectedSize,
    });

    setIsWishlisted(result.isWishlisted);
  };

  // Adds the selected product variant to the cart and triggers brief visual feedback
  const handleAddToCart = async () => {
    if (!product) return;

    const resolvedSize = selectedSize ?? product.sizes?.[0] ?? "";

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

  // Display loading message while fetching the product.
  if (loading) {
    return (
      <main className="product-not-found">
        <p>Loading product details...</p>
      </main>
    );
  }

  // Display custom page when the product doesn't exist.
  if (isNotFound) {
    return <ProductNotFound />;
  }

  // Display error message if the API request fails.
  if (error) {
    return (
      <main className="product-not-found">
        <h1>Unable to Load Product</h1>
        <p>{error}</p>
        <Link href="/explore">Back to Explore</Link>
      </main>
    );
  }

  // Display message if the product doesn't exist.
  if (!product) {
    return (
      <main className="product-not-found">
        <h1>Product Not Found</h1>
        <p>Sorry, we couldn't find this product.</p>
        <Link href="/explore">Back to Explore</Link>
      </main>
    );
  }

  return (
    <main className="product-details-page">
      <Link href="/explore" className="back-to-explore">
        ← Back to Explore
      </Link>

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

          {/* Display size options */}
          {product.sizes && product.sizes.length > 0 && (
            <div className="product-size-section">
              <h3>Select Size</h3>

              <div className="product-size-options">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    className={`product-size-btn ${
                      selectedSize === size ? "selected" : ""
                    }`}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Display color options when available */}
          {colorOptions.length > 0 && (
            <div className="product-color-section">
              <h3>
                Select Color
                {selectedColor && `: ${selectedColor}`}
              </h3>

              <div className="product-color-options">
                {colorOptions.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`product-color-btn ${
                      selectedColor === color ? "selected" : ""
                    }`}
                    style={{ background: getSwatchBackground(color) }}
                    aria-label={`Select ${color}`}
                    aria-pressed={selectedColor === color}
                    onClick={() => handleColorChange(color)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Add or remove the product from the wishlist */}
          <div className="product-details-actions">
            <button
              type="button"
              className={`product-cart-btn ${addedToCart ? "added" : ""}`}
              onClick={handleAddToCart}
            >
              {addedToCart ? "✓ Added to Cart" : "Add to Cart"}
            </button>

            <button
              type="button"
              className={`product-wishlist-btn ${isWishlisted ? "active" : ""}`}
              onClick={toggleWishlist}
              aria-pressed={isWishlisted}
            >
              {isWishlisted ? "♥ Added to Wishlist" : "♡ Add to Wishlist"}
            </button>

            {/* Navigate to Try-On with the selected product options */}
            <Link
              href={`/explore/try-on?productId=${product._id}&size=${encodeURIComponent(selectedSize ?? "")}&color=${encodeURIComponent(selectedColor ?? "")}`}
              className="product-try-on-btn"
            >
              Try On
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
