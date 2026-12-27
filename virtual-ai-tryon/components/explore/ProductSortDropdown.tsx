interface ProductSortDropdownProps {
  sortOption: string;
  onSortChange: (value: string) => void;
}

export default function ProductSortDropdown({
  sortOption,
  onSortChange,
}: ProductSortDropdownProps) {
  return (
    <div className="product-sort">
      <label htmlFor="product-sort-select">Sort by</label>

      <div className="product-sort-select-wrap">
        <select
          id="product-sort-select"
          value={sortOption}
          onChange={(event) => onSortChange(event.target.value)}
        >
          <option value="default">Recommended</option>
          <option value="price-low-high">Price: Low to High</option>
          <option value="price-high-low">Price: High to Low</option>
          <option value="name-a-z">Name: A to Z</option>
        </select>

        <span className="product-sort-chevron" aria-hidden="true">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M5 7.5L10 12.5L15 7.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </div>
    </div>
  );
}
