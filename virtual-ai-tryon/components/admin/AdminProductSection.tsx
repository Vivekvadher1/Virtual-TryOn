"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { getAuthHeaders } from "@/utils/auth";
import {
  ColorVariantItem,
  ColorVariantRow,
  createEmptyProductForm,
  createVariantRow,
  PRODUCT_CATEGORIES,
  PRODUCT_GENDERS,
  ProductCategory,
  ProductFormState,
  ProductGender,
  ProductItem,
} from "@/types/admin";
import Pagination from "../ui/Pagination";
import LoadingSpinner from "../ui/LoadingSpinner";
import ProductSearchBar from "../explore/ProductSearchBar";
import ProductCategoryFilter from "../explore/ProductCategoryFilter";
import ProductSortDropdown from "../explore/ProductSortDropdown";

const ADMIN_ITEMS_PER_PAGE = 10;

interface VariantStockEntry {
  color: string;
  size: string;
  stock: number;
}

type ProductWithStock = ProductItem & {
  variantStock?: VariantStockEntry[];
};

interface AdminProductsSectionProps {
  apiBaseUrl: string;
  products: ProductWithStock[];
  loadingProducts: boolean;
  onRefreshData: () => Promise<void>;
  onError: (msg: string | null) => void;
  onSuccess: (msg: string | null) => void;
}

function splitCommaList(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }

  return result;
}

function stockKey(color: string, size: string): string {
  return `${color.trim().toLowerCase()}__${size.trim().toLowerCase()}`;
}

function getTotalStockForProduct(product: ProductWithStock): number {
  if (
    !Array.isArray(product.variantStock) ||
    product.variantStock.length === 0
  ) {
    return 0;
  }

  return product.variantStock.reduce(
    (sum, entry) => sum + Math.max(0, Number(entry.stock) || 0),
    0,
  );
}

export default function AdminProductsSection({
  apiBaseUrl,
  products,
  loadingProducts,
  onRefreshData,
  onError,
  onSuccess,
}: AdminProductsSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [sortOption, setSortOption] = useState<string>("default");
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(() =>
    createEmptyProductForm(),
  );
  const [stockMap, setStockMap] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingVariantRowId, setUploadingVariantRowId] = useState<
    string | null
  >(null);

  const [pageState, setPageState] = useState({
    page: 1,
    filterKey: "",
  });

  const activeColors = useMemo(() => {
    const fromText = splitCommaList(form.colorsText);
    if (fromText.length > 0) return fromText;

    const fromVariants = Array.from(
      new Set(form.colorVariants.map((v) => v.color.trim()).filter(Boolean)),
    );

    if (fromVariants.length > 0) return fromVariants;
    return ["Default"];
  }, [form.colorsText, form.colorVariants]);

  const activeSizes = useMemo(() => {
    const fromText = splitCommaList(form.sizesText);
    return fromText.length > 0 ? fromText : ["One Size"];
  }, [form.sizesText]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = products.filter((item) => {
      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;

      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.gender || "Unisex").toLowerCase().includes(q);

      return matchesCategory && matchesSearch;
    });

    const sorted = [...matched];

    if (sortOption === "price-low-high") {
      sorted.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortOption === "price-high-low") {
      sorted.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortOption === "name-a-z") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }

    return sorted;
  }, [products, searchQuery, categoryFilter, sortOption]);

  const filterKey = `${searchQuery}__${categoryFilter}__${sortOption}`;
  const currentPage = pageState.filterKey === filterKey ? pageState.page : 1;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / ADMIN_ITEMS_PER_PAGE),
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    const startIndex = (safePage - 1) * ADMIN_ITEMS_PER_PAGE;

    return filteredProducts.slice(
      startIndex,
      startIndex + ADMIN_ITEMS_PER_PAGE,
    );
  }, [filteredProducts, safePage]);

  function handlePageChange(nextPage: number) {
    setPageState({
      page: nextPage,
      filterKey,
    });
  }

  function resetForm() {
    setEditingProductId(null);
    setForm(createEmptyProductForm());
    setStockMap({});
  }

  function handleStockChange(color: string, size: string, rawValue: string) {
    const parsed =
      rawValue === "" ? 0 : Math.max(0, Math.floor(Number(rawValue)));

    const safeValue = Number.isFinite(parsed) ? parsed : 0;
    const key = stockKey(color, size);

    setStockMap((prev) => ({
      ...prev,
      [key]: safeValue,
    }));
  }

  function applyBulkStock(value: number) {
    const safeValue = Math.max(0, Math.floor(Number(value) || 0));

    setStockMap((prev) => {
      const next = { ...prev };

      for (const color of activeColors) {
        for (const size of activeSizes) {
          next[stockKey(color, size)] = safeValue;
        }
      }

      return next;
    });
  }

  async function uploadImageToCloudinary(
    file: File,
    category: ProductCategory,
  ): Promise<{ url: string; publicId: string }> {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("category", category);

    const res = await fetch(`${apiBaseUrl}/api/upload/image`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: formData,
    });

    const json = await res.json().catch(() => ({}));

    if (!res.ok || !json?.image?.url || !json?.image?.public_id) {
      throw new Error(json?.message || "Image upload failed.");
    }

    return {
      url: json.image.url,
      publicId: json.image.public_id,
    };
  }

  async function handleMainImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    onError(null);
    onSuccess(null);
    setUploadingMain(true);

    try {
      const uploaded = await uploadImageToCloudinary(file, form.category);

      setForm((prev) => ({
        ...prev,
        image: uploaded.url,
        imagePublicId: uploaded.publicId,
      }));

      onSuccess("Main product image uploaded to Cloudinary.");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Main image upload failed.");
    } finally {
      setUploadingMain(false);
      e.target.value = "";
    }
  }

  function addVariantRow() {
    setForm((prev) => ({
      ...prev,
      colorVariants: [...prev.colorVariants, createVariantRow()],
    }));
  }

  function updateVariantField(
    rowId: string,
    field: keyof ColorVariantItem,
    value: string,
  ) {
    setForm((prev) => ({
      ...prev,
      colorVariants: prev.colorVariants.map((row) =>
        row.rowId === rowId ? { ...row, [field]: value } : row,
      ),
    }));
  }

  async function handleVariantImageChange(
    rowId: string,
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    onError(null);
    onSuccess(null);
    setUploadingVariantRowId(rowId);

    try {
      const uploaded = await uploadImageToCloudinary(file, form.category);

      setForm((prev) => ({
        ...prev,
        colorVariants: prev.colorVariants.map((row) =>
          row.rowId === rowId
            ? {
                ...row,
                image: uploaded.url,
                imagePublicId: uploaded.publicId,
              }
            : row,
        ),
      }));

      onSuccess("Variant image uploaded to Cloudinary.");
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Variant image upload failed.",
      );
    } finally {
      setUploadingVariantRowId(null);
      e.target.value = "";
    }
  }

  function removeVariantRow(rowId: string) {
    setForm((prev) => ({
      ...prev,
      colorVariants: prev.colorVariants.filter((row) => row.rowId !== rowId),
    }));
  }

  function startEdit(product: ProductWithStock) {
    onError(null);
    onSuccess(null);

    setEditingProductId(product._id);

    setForm({
      name: product.name,
      category: product.category,
      gender: product.gender || "Unisex",
      price: String(product.price),
      description: product.description,
      sizesText: (product.sizes || []).join(", "),
      colorsText: (product.colors || []).join(", "),
      image: product.image,
      imagePublicId: product.imagePublicId,
      colorVariants: (product.colorVariants || []).map((v) =>
        createVariantRow(v),
      ),
    });

    const nextStockMap: Record<string, number> = {};

    for (const entry of product.variantStock || []) {
      if (!entry.color || !entry.size) continue;

      nextStockMap[stockKey(entry.color, entry.size)] = Math.max(
        0,
        Number(entry.stock) || 0,
      );
    }

    setStockMap(nextStockMap);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onError(null);
    onSuccess(null);

    const numericPrice = Number(form.price);

    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      onError("Please enter a valid non-negative price.");
      return;
    }

    if (!form.image.trim() || !form.imagePublicId.trim()) {
      onError("Main product image URL and Cloudinary public ID are required.");
      return;
    }

    const cleanedVariants: ColorVariantItem[] = [];

    for (const row of form.colorVariants) {
      const color = row.color.trim();
      const image = row.image.trim();
      const imagePublicId = row.imagePublicId.trim();

      if (!color && !image && !imagePublicId) continue;

      if (!color || !image || !imagePublicId) {
        onError(
          "Each color variant needs Color Name, Image URL, and Image Public ID.",
        );
        return;
      }

      cleanedVariants.push({
        color,
        image,
        imagePublicId,
      });
    }

    const parsedColors = splitCommaList(form.colorsText);

    const resolvedColors =
      parsedColors.length > 0
        ? parsedColors
        : Array.from(new Set(cleanedVariants.map((v) => v.color)));

    const parsedSizes = splitCommaList(form.sizesText);
    const variantStock: VariantStockEntry[] = [];

    for (const color of activeColors) {
      for (const size of activeSizes) {
        const count = Math.max(0, Number(stockMap[stockKey(color, size)] ?? 0));

        variantStock.push({
          color,
          size,
          stock: count,
        });
      }
    }

    const payload = {
      name: form.name.trim(),
      category: form.category,
      gender: form.gender,
      price: numericPrice,
      description: form.description.trim(),
      sizes: parsedSizes,
      colors: resolvedColors,
      image: form.image.trim(),
      imagePublicId: form.imagePublicId.trim(),
      colorVariants: cleanedVariants,
      variantStock,
    };

    setSaving(true);

    try {
      const url = editingProductId
        ? `${apiBaseUrl}/api/products/${editingProductId}`
        : `${apiBaseUrl}/api/products`;

      const method = editingProductId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: getAuthHeaders({
          "Content-Type": "application/json",
        }),
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(json?.message || "Failed to save product.");
      }

      onSuccess(
        editingProductId
          ? "Product updated successfully."
          : "Product created successfully.",
      );

      resetForm();
      await onRefreshData();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Error saving product.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product: ProductWithStock) {
    const confirmed = window.confirm(
      `Delete "${product.name}"? This removes the product and its Cloudinary images.`,
    );

    if (!confirmed) return;

    onError(null);
    onSuccess(null);

    try {
      const res = await fetch(`${apiBaseUrl}/api/products/${product._id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(json?.message || "Failed to delete product.");
      }

      if (editingProductId === product._id) {
        resetForm();
      }

      onSuccess(`Deleted "${product.name}".`);
      await onRefreshData();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Error deleting product.");
    }
  }

  const formTotalStock = useMemo(() => {
    let total = 0;

    for (const color of activeColors) {
      for (const size of activeSizes) {
        total += Math.max(0, Number(stockMap[stockKey(color, size)] ?? 0));
      }
    }

    return total;
  }, [activeColors, activeSizes, stockMap]);

  return (
    <div className="admin-products">
      <div className="admin-products-intro">
        <div>
          <span className="admin-products-kicker">CATALOG MANAGEMENT</span>
          <h2 className="admin-products-heading">Your product collection</h2>
          <p className="admin-products-description">
            Create garments, manage color variants and keep inventory accurate
            across every size.
          </p>
        </div>

        <div className="admin-products-summary">
          <div className="admin-products-summary-icon" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div>
            <strong>{products.length.toLocaleString("en-IN")}</strong>
            <span>Products in catalog</span>
          </div>
        </div>
      </div>

      <section className="admin-panel admin-products-form-panel">
        <div className="admin-panel-header admin-products-panel-header">
          <div>
            <span className="admin-products-section-label">
              {editingProductId ? "PRODUCT EDITOR" : "NEW LISTING"}
            </span>
            <h2 className="admin-panel-title">
              {editingProductId ? "Edit product details" : "Add a new product"}
            </h2>
            <p className="admin-panel-desc">
              {editingProductId
                ? `You're updating product ID: ${editingProductId}`
                : "Add the garment details, images and inventory information below."}
            </p>
          </div>

          {editingProductId && (
            <button
              type="button"
              onClick={resetForm}
              className="admin-secondary-btn"
            >
              Cancel editing
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="admin-products-form-section">
            <div className="admin-products-form-section-heading">
              <span className="admin-products-step">01</span>
              <div>
                <h3>Product information</h3>
                <p>Give your garment a name and define its collection.</p>
              </div>
            </div>

            <div className="admin-form-grid">
              <div className="admin-field">
                <label htmlFor="prod-name" className="admin-label">
                  Product name *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Oversized Cotton Hoodie"
                  className="admin-input"
                />
              </div>

              <div className="admin-field">
                <label htmlFor="prod-price" className="admin-label">
                  Price (INR ₹) *
                </label>
                <div className="admin-products-price-field">
                  <span aria-hidden="true">₹</span>
                  <input
                    id="prod-price"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                    placeholder="1499"
                    className="admin-input"
                  />
                </div>
              </div>

              <div className="admin-field">
                <label htmlFor="prod-category" className="admin-label">
                  Category *
                </label>
                <select
                  id="prod-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      category: e.target.value as ProductCategory,
                    }))
                  }
                  className="admin-select"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="admin-field">
                <label htmlFor="prod-gender" className="admin-label">
                  Gender
                </label>
                <select
                  id="prod-gender"
                  value={form.gender}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      gender: e.target.value as ProductGender,
                    }))
                  }
                  className="admin-select"
                >
                  {PRODUCT_GENDERS.map((gender) => (
                    <option key={gender} value={gender}>
                      {gender}
                    </option>
                  ))}
                </select>
              </div>

              <div className="admin-field">
                <label htmlFor="prod-sizes" className="admin-label">
                  Available sizes
                </label>
                <input
                  id="prod-sizes"
                  type="text"
                  value={form.sizesText}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      sizesText: e.target.value,
                    }))
                  }
                  placeholder="S, M, L, XL"
                  className="admin-input"
                />
                <span className="admin-products-field-note">
                  Separate each size with a comma.
                </span>
              </div>

              <div className="admin-field">
                <label htmlFor="prod-colors" className="admin-label">
                  Available colors
                </label>
                <input
                  id="prod-colors"
                  type="text"
                  value={form.colorsText}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      colorsText: e.target.value,
                    }))
                  }
                  placeholder="Black, Lavender, Charcoal"
                  className="admin-input"
                />
                <span className="admin-products-field-note">
                  Separate each color with a comma.
                </span>
              </div>

              <div className="admin-field admin-field-full">
                <label htmlFor="prod-desc" className="admin-label">
                  Product description *
                </label>
                <textarea
                  id="prod-desc"
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Fabric details, fit notes, and try-on guidance..."
                  className="admin-textarea"
                />
              </div>
            </div>
          </div>

          <div className="admin-products-form-section">
            <div className="admin-products-form-section-heading">
              <span className="admin-products-step">02</span>
              <div>
                <h3>Inventory by variant</h3>
                <p>Set available stock for each color and size combination.</p>
              </div>
              <div className="admin-products-stock-total">
                <span>Total units</span>
                <strong>{formTotalStock.toLocaleString("en-IN")}</strong>
              </div>
            </div>

            <div className="admin-variants-box admin-products-stock-box">
              <div className="admin-products-stock-toolbar">
                <div>
                  <span className="admin-label">Stock matrix</span>
                  <p className="admin-hint">
                    Set a value of 0 for variants that are out of stock.
                  </p>
                </div>

                <div className="admin-row-actions">
                  <button
                    type="button"
                    onClick={() => applyBulkStock(10)}
                    className="admin-secondary-btn"
                  >
                    Set all to 10
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBulkStock(0)}
                    className="admin-secondary-btn"
                  >
                    Clear all
                  </button>
                </div>
              </div>

              <div className="admin-table-wrap admin-products-stock-table">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Color</th>
                      {activeSizes.map((size) => (
                        <th key={size}>{size}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activeColors.map((color) => (
                      <tr key={color}>
                        <td>
                          <strong>{color}</strong>
                        </td>
                        {activeSizes.map((size) => {
                          const key = stockKey(color, size);
                          const value = stockMap[key] ?? 0;

                          return (
                            <td key={key}>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                aria-label={`Stock for ${color} ${size}`}
                                value={value}
                                onChange={(e) =>
                                  handleStockChange(color, size, e.target.value)
                                }
                                className="admin-input"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="admin-products-form-section">
            <div className="admin-products-form-section-heading">
              <span className="admin-products-step">03</span>
              <div>
                <h3>Product imagery</h3>
                <p>
                  Upload the main garment image and connect its Cloudinary
                  details.
                </p>
              </div>
            </div>

            <div className="admin-field admin-field-full">
              <label htmlFor="prod-image-file" className="admin-label">
                Main product image *
              </label>

              <div className="admin-upload-box admin-products-upload-box">
                <div className="admin-products-image-preview">
                  {form.image ? (
                    <Image
                      src={form.image}
                      alt={form.name || "Product preview"}
                      width={76}
                      height={96}
                      sizes="76px"
                      unoptimized
                      className="admin-preview-img"
                    />
                  ) : (
                    <div className="admin-products-image-placeholder">
                      <span aria-hidden="true">+</span>
                      <small>Preview</small>
                    </div>
                  )}
                </div>

                <div className="admin-products-upload-content">
                  <div className="admin-products-upload-text">
                    <strong>
                      {uploadingMain
                        ? "Uploading your image..."
                        : form.image
                          ? "Image ready — replace or update below"
                          : "Browse... No file selected."}
                    </strong>
                    <p className="admin-hint">
                      Select a JPG, PNG or WEBP image to upload automatically,
                      or paste URL &amp; public ID below.
                    </p>
                  </div>
                  <label
                    htmlFor="prod-image-file"
                    className={`admin-products-upload-trigger ${
                      uploadingMain ? "is-disabled" : ""
                    }`}
                  >
                    {uploadingMain ? "Uploading..." : "Choose image"}
                  </label>
                  <input
                    id="prod-image-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingMain}
                    onChange={handleMainImageChange}
                  />
                </div>
              </div>
            </div>

            <div className="admin-form-grid admin-products-image-fields">
              <div className="admin-field">
                <label htmlFor="prod-image-url" className="admin-label">
                  Main image URL *
                </label>
                <input
                  id="prod-image-url"
                  type="url"
                  required
                  value={form.image}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, image: e.target.value }))
                  }
                  placeholder="https://res.cloudinary.com/..."
                  className="admin-input"
                />
              </div>

              <div className="admin-field">
                <label htmlFor="prod-image-public-id" className="admin-label">
                  Cloudinary public ID *
                </label>
                <input
                  id="prod-image-public-id"
                  type="text"
                  required
                  value={form.imagePublicId}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      imagePublicId: e.target.value,
                    }))
                  }
                  placeholder="virtual-ai-tryon/products/Top/..."
                  className="admin-input"
                />
              </div>
            </div>
          </div>

          <div className="admin-products-form-section">
            <div className="admin-products-form-section-heading">
              <span className="admin-products-step">04</span>
              <div>
                <h3>Color variant images</h3>
                <p>
                  Add a separate garment image for each color when available.
                </p>
              </div>
              <button
                type="button"
                onClick={addVariantRow}
                className="admin-secondary-btn admin-products-add-variant"
              >
                + Add color variant
              </button>
            </div>

            <div className="admin-products-variants-list">
              {form.colorVariants.length === 0 ? (
                <div className="admin-products-variants-empty">
                  <span aria-hidden="true">+</span>
                  <div>
                    <strong>No color variants added</strong>
                    <p>
                      Add variants when a product has different images for
                      different colors.
                    </p>
                  </div>
                </div>
              ) : (
                form.colorVariants.map((variant: ColorVariantRow, index) => (
                  <div
                    key={variant.rowId}
                    className="admin-variant-row admin-products-variant-row"
                  >
                    <div className="admin-products-variant-number">
                      {String(index + 1).padStart(2, "0")}
                    </div>

                    <div className="admin-products-variant-fields">
                      <div className="admin-field">
                        <label
                          htmlFor={`variant-color-${variant.rowId}`}
                          className="admin-label"
                        >
                          Color name
                        </label>
                        <input
                          id={`variant-color-${variant.rowId}`}
                          type="text"
                          value={variant.color}
                          onChange={(e) =>
                            updateVariantField(
                              variant.rowId,
                              "color",
                              e.target.value,
                            )
                          }
                          placeholder="Lavender"
                          className="admin-input"
                        />
                      </div>

                      <div className="admin-field">
                        <label
                          htmlFor={`variant-image-${variant.rowId}`}
                          className="admin-label"
                        >
                          Variant image URL
                        </label>
                        <input
                          id={`variant-image-${variant.rowId}`}
                          type="text"
                          value={variant.image}
                          onChange={(e) =>
                            updateVariantField(
                              variant.rowId,
                              "image",
                              e.target.value,
                            )
                          }
                          placeholder="Variant image URL"
                          className="admin-input"
                        />
                      </div>

                      <div className="admin-field">
                        <label
                          htmlFor={`variant-public-id-${variant.rowId}`}
                          className="admin-label"
                        >
                          Cloudinary public ID
                        </label>
                        <input
                          id={`variant-public-id-${variant.rowId}`}
                          type="text"
                          value={variant.imagePublicId}
                          onChange={(e) =>
                            updateVariantField(
                              variant.rowId,
                              "imagePublicId",
                              e.target.value,
                            )
                          }
                          placeholder="Variant public ID"
                          className="admin-input"
                        />
                      </div>
                    </div>

                    <div className="admin-products-variant-actions">
                      <label
                        className={`admin-products-variant-upload ${
                          uploadingVariantRowId === variant.rowId
                            ? "is-disabled"
                            : ""
                        }`}
                      >
                        {uploadingVariantRowId === variant.rowId
                          ? "Uploading..."
                          : "Upload image"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          hidden
                          disabled={uploadingVariantRowId === variant.rowId}
                          onChange={(e) =>
                            handleVariantImageChange(variant.rowId, e)
                          }
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => removeVariantRow(variant.rowId)}
                        className="admin-danger-btn"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="admin-form-actions admin-products-form-actions">
            <button
              type="submit"
              disabled={saving || uploadingMain}
              className="admin-primary-btn"
            >
              {saving
                ? "Saving product..."
                : editingProductId
                  ? "Update product"
                  : "Create product"}
            </button>

            {editingProductId && (
              <button
                type="button"
                onClick={resetForm}
                className="admin-secondary-btn"
              >
                Reset form
              </button>
            )}

            <span className="admin-products-save-note">
              Product details are saved to your catalog.
            </span>
          </div>
        </form>
      </section>

      <section className="admin-panel admin-products-catalog-panel">
        <div className="admin-panel-header admin-products-panel-header">
          <div>
            <span className="admin-products-section-label">
              INVENTORY OVERVIEW
            </span>
            <h2 className="admin-panel-title">Product catalog</h2>
            <p className="admin-panel-desc">
              Search, filter, edit and remove products from your collection.
            </p>
          </div>

          <div className="admin-products-catalog-count">
            <strong>{filteredProducts.length}</strong>
            <span>
              {filteredProducts.length === 1
                ? "matching item"
                : "matching items"}
            </span>
          </div>
        </div>

        <div className="admin-catalog-controls admin-products-catalog-controls">
          <div className="admin-toolbar-top">
            <ProductSearchBar
              searchTerm={searchQuery}
              onSearchChange={setSearchQuery}
            />
            <ProductSortDropdown
              sortOption={sortOption}
              onSortChange={setSortOption}
            />
          </div>

          <ProductCategoryFilter
            selectedCategory={categoryFilter}
            onCategoryChange={setCategoryFilter}
          />
        </div>

        {loadingProducts ? (
          <div className="admin-products-loading">
            <LoadingSpinner label="Loading products..." />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="admin-products-empty" role="status">
            <span className="admin-products-empty-mark" aria-hidden="true">
              —
            </span>
            <h3>No products found</h3>
            <p>
              Try another search term or category, or add a new product to your
              catalog.
            </p>
          </div>
        ) : (
          <>
            <div className="admin-table-wrap admin-products-catalog-table-wrap">
              <table className="admin-table admin-products-catalog-table">
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col">Category</th>
                    <th scope="col">Gender</th>
                    <th scope="col">Price</th>
                    <th scope="col">Variants</th>
                    <th scope="col">Total stock</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedProducts.map((product) => {
                    const totalStock = getTotalStockForProduct(product);
                    const variantCount = product.colorVariants?.length || 0;
                    const sizeCount = product.sizes?.length || 0;
                    const colorCount = product.colors?.length || 0;

                    return (
                      <tr key={product._id}>
                        <td data-label="Product">
                          <div className="admin-products-product-cell">
                            <div className="admin-products-image-frame">
                              <Image
                                src={product.image}
                                alt={`${product.name} product image`}
                                width={68}
                                height={86}
                                sizes="68px"
                                unoptimized
                                className="admin-thumb admin-products-product-image"
                              />
                            </div>

                            <div className="admin-products-product-meta">
                              <strong title={product.name}>
                                {product.name}
                              </strong>
                              <span className="admin-products-product-details">
                                {sizeCount} {sizeCount === 1 ? "size" : "sizes"}
                                <span aria-hidden="true">·</span>
                                {colorCount}{" "}
                                {colorCount === 1 ? "color" : "colors"}
                              </span>
                              <span className="admin-products-product-id">
                                ID: {product._id.slice(-8)}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td data-label="Category">
                          <span className="admin-products-category admin-products-category-badge">
                            {product.category}
                          </span>
                        </td>

                        <td data-label="Gender">
                          <span className="admin-products-gender-badge">
                            {product.gender || "Unisex"}
                          </span>
                        </td>

                        <td data-label="Price">
                          <span className="admin-products-price">
                            ₹{Number(product.price).toLocaleString("en-IN")}
                          </span>
                        </td>

                        <td data-label="Variants">
                          <div className="admin-products-variant-summary">
                            <strong className="admin-products-variant-count">
                              {variantCount}
                            </strong>
                            <span>
                              {variantCount === 1 ? "variant" : "variants"}
                            </span>
                          </div>
                        </td>

                        <td data-label="Total stock">
                          <div
                            className={`admin-products-stock-indicator ${
                              totalStock > 0 ? "is-in-stock" : "is-out-stock"
                            }`}
                          >
                            <span
                              className="admin-products-stock-dot"
                              aria-hidden="true"
                            />
                            <div>
                              <strong>
                                {totalStock.toLocaleString("en-IN")}
                              </strong>
                              <span>
                                {totalStock > 0 ? "In stock" : "Out of stock"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td data-label="Actions">
                          <div className="admin-row-actions admin-products-row-actions">
                            <button
                              type="button"
                              onClick={() => startEdit(product)}
                              className="admin-secondary-btn admin-products-edit-btn"
                              aria-label={`Edit ${product.name}`}
                            >
                              <span aria-hidden="true">✎</span>
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(product)}
                              className="admin-danger-btn admin-products-delete-btn"
                              aria-label={`Delete ${product.name}`}
                            >
                              <span aria-hidden="true">×</span>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="admin-products-pagination">
              <Pagination
                currentPage={safePage}
                totalItems={filteredProducts.length}
                itemsPerPage={ADMIN_ITEMS_PER_PAGE}
                onPageChange={handlePageChange}
                itemLabel="products"
              />
            </div>
          </>
        )}
      </section>
    </div>
  );
}
