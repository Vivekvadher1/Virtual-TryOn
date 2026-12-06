"use client";

import { useMemo } from "react";

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

// Builds a compact page sequence with ellipsis markers for large page counts
function buildPageNumbers(
  currentPage: number,
  totalPages: number,
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];
  const leftSibling = Math.max(2, currentPage - 1);
  const rightSibling = Math.min(totalPages - 1, currentPage + 1);

  if (leftSibling > 2) {
    pages.push("ellipsis");
  }

  for (let p = leftSibling; p <= rightSibling; p += 1) {
    pages.push(p);
  }

  if (rightSibling < totalPages - 1) {
    pages.push("ellipsis");
  }

  pages.push(totalPages);
  return pages;
}

// Renders a reusable pagination bar with item range summary and page pills
export default function Pagination({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
  itemLabel = "items",
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const pageTokens = useMemo(
    () => buildPageNumbers(safePage, totalPages),
    [safePage, totalPages],
  );

  if (totalItems === 0 || totalPages <= 1) {
    return null;
  }

  const startItem = (safePage - 1) * itemsPerPage + 1;
  const endItem = Math.min(safePage * itemsPerPage, totalItems);

  return (
    <nav className="pagination-bar" aria-label="Pagination">
      <p className="pagination-summary">
        Showing <strong>{startItem}</strong>–<strong>{endItem}</strong> of{" "}
        <strong>{totalItems}</strong> {itemLabel}
      </p>

      <div className="pagination-controls">
        <button
          type="button"
          className="pagination-nav-btn"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
        >
          ← Prev
        </button>

        <div className="pagination-pages">
          {pageTokens.map((token, index) =>
            token === "ellipsis" ? (
              <span key={`ellipsis-${index}`} className="pagination-ellipsis">
                …
              </span>
            ) : (
              <button
                key={token}
                type="button"
                className={`pagination-page-btn ${
                  token === safePage ? "is-active" : ""
                }`}
                aria-current={token === safePage ? "page" : undefined}
                onClick={() => onPageChange(token)}
              >
                {token}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          className="pagination-nav-btn"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
        >
          Next →
        </button>
      </div>
    </nav>
  );
}
