"use client";

import { useEffect, useState, Suspense, useMemo, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";

import ProductCard from "@/components/explore/ProductCard";
import ProductCategoryFilter from "@/components/explore/ProductCategoryFilter";
import ProductSortDropdown from "@/components/explore/ProductSortDropdown";
import ProductSearchBar from "@/components/explore/ProductSearchBar";
import Pagination from "@/components/ui/Pagination";
import ProductStatusCard from "@/components/explore/ProductStatusCard";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/ui/Reveal";
import { Button } from "@/components/ui/button";

import type { Product, ProductsApiResponse } from "@/types/product";

import {
  filterAndSortProducts,
  GENDER_OPTIONS,
  paginateItems,
  type GenderOption,
} from "@/utils/productCatalog";

import { gsap } from "@/lib/gsap";
import { useGSAP } from "@gsap/react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

const ITEMS_PER_PAGE = 12;

function ExplorePageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Category is derived from the URL.
  const categoryFromUrl = searchParams.get("category");
  const selectedCategory = categoryFromUrl || "All";

  const pageRef = useRef<HTMLElement>(null);

  const [selectedGender, setSelectedGender] = useState<GenderOption>("All");
  const [sortOption, setSortOption] = useState("default");
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Pagination state is associated with the filters used to reach that page.
  const [paginationState, setPaginationState] = useState<{
    filterKey: string;
    page: number;
  }>({
    filterKey: "",
    page: 1,
  });

  // A changed filter automatically resolves to page 1.
  // No useEffect or synchronous state update is needed.
  const filterKey = JSON.stringify([
    selectedCategory,
    selectedGender,
    searchTerm,
    sortOption,
  ]);

  const currentPage =
    paginationState.filterKey === filterKey ? paginationState.page : 1;

  // Fetch products.
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_BASE}/api/products`);

        if (!response.ok) {
          throw new Error("Failed to fetch products.");
        }

        const result: ProductsApiResponse = await response.json();

        if (!result.success) {
          throw new Error("Unable to load products.");
        }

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

  // Keep category selection synchronized with the URL.
  const handleCategoryChange = (category: string) => {
    const nextParams = new URLSearchParams(searchParams.toString());

    if (category === "All") {
      nextParams.delete("category");
    } else {
      nextParams.set("category", category);
    }

    const queryString = nextParams.toString();

    router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  };

  // Reset all filters and pagination.
  const handleResetFilters = () => {
    setSelectedGender("All");
    setSearchTerm("");
    setSortOption("default");

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("category");

    const queryString = nextParams.toString();

    router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });

    // Invalidate the previous pagination state.
    setPaginationState({
      filterKey: "",
      page: 1,
    });
  };

  // Filter and sort products.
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

  // Paginate the filtered products.
  const { pageItems: paginatedProducts, safePage } = useMemo(
    () => paginateItems(sortedProducts, currentPage, ITEMS_PER_PAGE),
    [sortedProducts, currentPage],
  );

  // Handle pagination.
  const handlePageChange = (page: number) => {
    setPaginationState({
      filterKey,
      page,
    });

    document
      .querySelector(".product-controls")
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  // GSAP product card animations.
  useGSAP(
    () => {
      if (loading || error) return;

      const cards = gsap.utils.toArray<HTMLElement>(".product-card");

      if (!cards.length) return;

      gsap.fromTo(
        cards,
        {
          opacity: 0,
          y: 20,
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.055,
          ease: "power3.out",
          clearProps: "transform,opacity",
        },
      );
    },
    {
      scope: pageRef,
      dependencies: [
        loading,
        error,
        safePage,
        selectedCategory,
        selectedGender,
        searchTerm,
        sortOption,
      ],
    },
  );

  return (
    <main className="explore-page" ref={pageRef}>
      <Container>
        <section className="explore-header">
          <Reveal>
            <div className="explore-heading-inner">
              <SectionHeading
                eyebrow="THE COLLECTION"
                title="Find your next favourite."
                description="Discover pieces that match your style. Explore the collection and experience your favourite looks through AI-powered virtual try-on."
                align="start"
              />
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="explore-header-bottom">
              <span className="explore-header-note">
                Thoughtfully selected fashion
              </span>
              <span className="explore-header-note">Virtual try-on ready</span>
            </div>
          </Reveal>
        </section>

        <section className="explore-catalog">
          <div className="catalog-intro">
            <div>
              <span className="catalog-eyebrow">EXPLORE THE RANGE</span>
              <h2>Browse the collection</h2>
            </div>
          </div>

          <Reveal delay={0.08}>
            <div className="catalog-category-panel">
              <ProductCategoryFilter
                selectedCategory={selectedCategory}
                onCategoryChange={handleCategoryChange}
              />
            </div>
          </Reveal>

          <div
            className="gender-filter-bar"
            role="group"
            aria-label="Filter by gender"
          >
            <span className="gender-filter-label">SHOP FOR</span>

            {GENDER_OPTIONS.map((gender) => (
              <button
                key={gender}
                type="button"
                className={`gender-filter-btn ${
                  selectedGender === gender ? "active" : ""
                }`}
                onClick={() => setSelectedGender(gender)}
                aria-pressed={selectedGender === gender}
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

              <Button
                type="button"
                className="reset-filters-button"
                onClick={handleResetFilters}
              >
                Clear filters
              </Button>
            </div>

            <ProductSearchBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
            />

            <p className="product-count" aria-live="polite">
              Showing <strong>{sortedProducts.length}</strong> products
            </p>
          </div>

          <section
            className="product-listing-section"
            aria-label="Product collection"
          >
            {loading ? (
              <LoadingSpinner label="Loading products..." />
            ) : error ? (
              <ProductStatusCard
                variant="connection"
                badge="CONNECTION ISSUE"
                titlePrefix="Unable to Load"
                titleHighlight="Products"
                description={error}
                actionLabel="Try Again"
                onAction={() => window.location.reload()}
                secondaryLabel="Back to Home"
                secondaryHref="/"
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
                variant="empty"
                badge="NO MATCHES"
                titlePrefix="No"
                titleHighlight="Products"
                description="Nothing matched your current search or filter. Try another keyword, category, or reset your filters."
                actionLabel="Reset Filters"
                onAction={handleResetFilters}
                secondaryLabel="Back to Home"
                secondaryHref="/"
              />
            )}
          </section>
        </section>
      </Container>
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
