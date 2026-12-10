"use client";

import { useEffect, useState, Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import ProductCard from "@/components/explore/ProductCard";
import ProductCategoryFilter from "@/components/explore/ProductCategoryFilter";
import ProductSortDropdown from "@/components/explore/ProductSortDropdown";
import ProductSearchBar from "@/components/explore/ProductSearchBar";
import Pagination from "@/components/ui/Pagination";
import type { Product, ProductsApiResponse } from "@/types/product";
import {
  filterAndSortProducts,
  GENDER_OPTIONS,
  paginateItems,
  type GenderOption,
} from "@/utils/productCatalog";
import ProductStatusCard from "@/components/explore/ProductStatusCard";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";
const ITEMS_PER_PAGE = 12;

function ExplorePageContent() {
  const searchParams = useSearchParams();
  const categoryFromUrl = searchParams.get("category");

  const [selectedGender, setSelectedGender] = useState<GenderOption>("All");
  const [selectedCategory, setSelectedCategory] = useState(
    categoryFromUrl || "All",
  );
  const [sortOption, setSortOption] = useState("default");
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setSelectedCategory(categoryFromUrl || "All");
  }, [categoryFromUrl]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_BASE}/api/products`);
        if (!response.ok) throw new Error("Failed to fetch products.");

        const result: ProductsApiResponse = await response.json();
        if (!result.success) throw new Error("Unable to load products.");

        setProducts(result.data);
      } catch (err) {
        console.error("Product fetching error:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading products.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, selectedGender, searchTerm, sortOption]);

  const handleResetFilters = () => {
    setSelectedCategory("All");
    setSelectedGender("All");
    setSearchTerm("");
    setSortOption("default");
    setCurrentPage(1);
  };

  const sortedProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        selectedCategory,
        selectedGender,
        searchTerm,
        sortOption,
      }),
    [products, selectedCategory, selectedGender, searchTerm, sortOption],
  );

  const { pageItems: paginatedProducts, safePage } = useMemo(
    () => paginateItems(sortedProducts, currentPage, ITEMS_PER_PAGE),
    [sortedProducts, currentPage],
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    document
      .querySelector(".product-controls")
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <main className="explore-page">
      <section className="explore-header">
        <p className="explore-label">DISCOVER YOUR STYLE</p>
        <h1>
          Explore the <span>Collection</span>
        </h1>
        <p className="explore-description">
          Discover fashion pieces and see how they look on you with our
          AI-powered virtual try-on experience.
        </p>
      </section>

      <ProductCategoryFilter
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
      />

      <div
        className="gender-filter-bar"
        role="group"
        aria-label="Filter by gender"
      >
        {GENDER_OPTIONS.map((gender) => (
          <button
            key={gender}
            type="button"
            className={`gender-filter-btn ${selectedGender === gender ? "active" : ""}`}
            onClick={() => setSelectedGender(gender)}
          >
            {gender}
          </button>
        ))}
      </div>

      <div className="product-controls">
        <div className="sort-reset-group">
          <ProductSortDropdown
            sortOption={sortOption}
            onSortChange={setSortOption}
          />
          <button
            type="button"
            className="reset-filters-button"
            onClick={handleResetFilters}
          >
            Clear Filters
          </button>
        </div>

        <ProductSearchBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
        />

        <p className="product-count">
          Showing {sortedProducts.length} products
        </p>
      </div>

      <section className="product-listing-section">
        {loading ? (
          <LoadingSpinner label="Loading products..." />
        ) : error ? (
          <ProductStatusCard
            badge="CONNECTION ISSUE"
            titlePrefix="Unable to Load"
            titleHighlight="Products"
            description={error}
            actionLabel="Try Again"
            onAction={() => window.location.reload()}
          />
        ) : sortedProducts.length > 0 ? (
          <>
            <div className="product-listing-grid">
              {paginatedProducts.map((product) => (
                <ProductCard
                  key={product._id}
                  id={product._id}
                  name={product.name}
                  category={product.category}
                  price={product.price}
                  image={product.image}
                  gender={product.gender}
                  colors={product.colors}
                  colorVariants={product.colorVariants}
                />
              ))}
            </div>

            <Pagination
              currentPage={safePage}
              totalItems={sortedProducts.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={handlePageChange}
              itemLabel="products"
            />
          </>
        ) : (
          <ProductStatusCard
            badge="NO MATCHES"
            titlePrefix="No"
            titleHighlight="Products"
            description="Nothing matched your current search or filter. Try another keyword, category, or reset your filters."
            actionLabel="Reset Filters"
            onAction={handleResetFilters}
          />
        )}
      </section>
    </main>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<LoadingSpinner label="Loading products..." />}>
      <ExplorePageContent />
    </Suspense>
  );
}