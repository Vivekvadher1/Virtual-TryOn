// "use client";

// import { useEffect, useState } from "react";
// import Image from "next/image";
// import Link from "next/link";

// import type { Product } from "@/types/product";

// // Key used to store wishlist product IDs in localStorage.
// const WISHLIST_KEY = "wishlist";

// // Wishlist page
// export default function WishlistPage() {
//   // Stores the products saved by the customer.
//   const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);

//   // Tracks whether wishlist products are loading.
//   const [loading, setLoading] = useState(true);

//   // Stores any error.
//   const [error, setError] = useState("");

//   // Fetch wishlist products.
//   useEffect(() => {
//     const fetchWishlist = async () => {
//       try {
//         setLoading(true);
//         setError("");

//         // Read saved product IDs from localStorage.
//         const savedWishlist = localStorage.getItem(WISHLIST_KEY);

//         // If no wishlist exists, display an empty wishlist.
//         const productIds: string[] = savedWishlist
//           ? JSON.parse(savedWishlist)
//           : [];

//         if (!Array.isArray(productIds) || productIds.length === 0) {
//           setWishlistProducts([]);
//           return;
//         }

//         // Fetch all products from the backend.
//         const response = await fetch("http://localhost:5000/api/products");

//         if (!response.ok) {
//           throw new Error("Failed to fetch products.");
//         }

//         const result: { success: boolean; data: Product[] } =
//           await response.json();

//         if (!result.success) {
//           throw new Error("Unable to load wishlist products.");
//         }

//         // Keep only products whose IDs exist in the wishlist.
//         const filteredProducts = result.data.filter((product) =>
//           productIds.includes(product._id),
//         );

//         setWishlistProducts(filteredProducts);
//       } catch (err) {
//         console.error("Wishlist fetching error:", err);

//         setError(err instanceof Error ? err.message : "Something went wrong.");
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchWishlist();
//   }, []);

//   // Remove a product from the wishlist.
//   const removeFromWishlist = (productId: string) => {
//     const savedWishlist = localStorage.getItem(WISHLIST_KEY);

//     const productIds: string[] = savedWishlist ? JSON.parse(savedWishlist) : [];

//     // Remove the selected product ID.
//     const updatedWishlist = productIds.filter((id) => id !== productId);

//     // Update localStorage.
//     localStorage.setItem(WISHLIST_KEY, JSON.stringify(updatedWishlist));
//     // window.dispatchEvent(new Event("wishlistUpdated"));

//     // Update the displayed products.
//     setWishlistProducts((previousProducts) =>
//       previousProducts.filter((product) => product._id !== productId),
//     );
//   };

//   // Loading state.
//   if (loading) {
//     return (
//       <main className="wishlist-page">
//         <div className="wishlist-status-card">
//           <span className="wishlist-badge">SAVED PICKS</span>
//           <p className="wishlist-status-text">Loading your wishlist...</p>
//         </div>
//       </main>
//     );
//   }

//   // Error state.
//   if (error) {
//     return (
//       <main className="wishlist-page">
//         <div className="wishlist-status-card">
//           <span className="wishlist-badge">SOMETHING WENT WRONG</span>
//           <h1>Unable to Load Wishlist</h1>
//           <p className="wishlist-status-text">{error}</p>
//         </div>
//       </main>
//     );
//   }

//   return (
//     <main className="wishlist-page">
//       <section className="wishlist-container">
//         <div className="wishlist-header">
//           <span className="wishlist-badge">YOUR CURATED EDIT</span>
//           <h1>
//             My <span>Wishlist</span>
//           </h1>
//           <p className="wishlist-count">
//             {wishlistProducts.length} saved{" "}
//             {wishlistProducts.length === 1 ? "product" : "products"}
//           </p>
//         </div>

//         {/* Empty wishlist state */}
//         {wishlistProducts.length === 0 ? (
//           <div className="wishlist-empty">
//             <span className="wishlist-empty-badge">EMPTY WISHLIST</span>
//             <h2>Your wishlist is empty</h2>
//             <p>Save your favourite products to find them here.</p>

//             <Link href="/explore" className="wishlist-empty-btn">
//               Explore Products
//             </Link>
//           </div>
//         ) : (
//           <div className="wishlist-grid">
//             {wishlistProducts.map((product) => (
//               <div key={product._id} className="wishlist-card">
//                 <Link
//                   href={`/explore/${product._id}`}
//                   className="wishlist-card-link"
//                 >
//                   <div className="wishlist-image-wrap">
//                     <Image
//                       src={product.image}
//                       alt={product.name}
//                       width={400}
//                       height={450}
//                     />
//                   </div>

//                   <div className="wishlist-card-body">
//                     <h2>{product.name}</h2>
//                   </div>
//                 </Link>

//                 <div className="wishlist-card-footer">
//                   <div className="wishlist-card-meta">
//                     <span className="wishlist-category">
//                       {product.category}
//                     </span>
//                     <span className="wishlist-price">
//                       ₹{product.price.toLocaleString("en-IN")}
//                     </span>
//                   </div>

//                   <button
//                     type="button"
//                     className="wishlist-remove-btn"
//                     onClick={() => removeFromWishlist(product._id)}
//                   >
//                     ♥ Remove from Wishlist
//                   </button>
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}
//       </section>
//     </main>
//   );
// }

"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import type { Product } from "@/types/product";
import {
  readWishlist,
  removeWishlistItem,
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

        if (!result.success) {
          throw new Error("Unable to load wishlist products.");
        }

        const productMap = new Map(
          result.data.map((product) => [product._id, product]),
        );

        const entries: WishlistedProductEntry[] = savedItems
          .map((savedItem) => {
            const product = productMap.get(savedItem.productId);
            if (!product) return null;

            return {
              product,
              savedItem,
              displayImage: resolveVariantImage(product, savedItem.color),
            };
          })
          .filter((entry): entry is WishlistedProductEntry => entry !== null);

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
  const handleRemoveFromWishlist = (productId: string) => {
    removeWishlistItem(productId);

    setWishlistEntries((previousEntries) =>
      previousEntries.filter((entry) => entry.product._id !== productId),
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
                <div key={product._id} className="wishlist-card">
                  <Link
                    href={`/explore/${product._id}`}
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
                      onClick={() => handleRemoveFromWishlist(product._id)}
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