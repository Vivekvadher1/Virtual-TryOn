"use client";

import React, { useEffect, useMemo, useState } from "react";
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

const ADMIN_ITEMS_PER_PAGE = 10;

interface AdminProductsSectionProps {
  apiBaseUrl: string;
  products: ProductItem[];
  loadingProducts: boolean;
  onRefreshData: () => Promise<void>;
  onError: (msg: string | null) => void;
  onSuccess: (msg: string | null) => void;
}

function splitCommaList(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Handles Product Create, Edit, Delete, Cloudinary Image Upload, and Catalog Filtering.
 */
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
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(() =>
    createEmptyProductForm(),
  );
  const [saving, setSaving] = useState(false);
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingVariantRowId, setUploadingVariantRowId] = useState<
    string | null
  >(null);
  const [currentPage, setCurrentPage] = useState(1);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.gender.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [products, searchQuery, categoryFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, categoryFilter]);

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

  function resetForm() {
    setEditingProductId(null);
    setForm(createEmptyProductForm());
  }

  /**
   * Uploads an image file to POST /api/upload/image using the selected category folder.
   */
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

    return { url: json.image.url, publicId: json.image.public_id };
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
            ? { ...row, image: uploaded.url, imagePublicId: uploaded.publicId }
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

  function startEdit(product: ProductItem) {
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
      cleanedVariants.push({ color, image, imagePublicId });
    }

    const parsedColors = splitCommaList(form.colorsText);
    const payload = {
      name: form.name.trim(),
      category: form.category,
      gender: form.gender,
      price: numericPrice,
      description: form.description.trim(),
      sizes: splitCommaList(form.sizesText),
      colors:
        parsedColors.length > 0
          ? parsedColors
          : Array.from(new Set(cleanedVariants.map((v) => v.color))),
      image: form.image.trim(),
      imagePublicId: form.imagePublicId.trim(),
      colorVariants: cleanedVariants,
    };

    setSaving(true);
    try {
      const url = editingProductId
        ? `${apiBaseUrl}/api/products/${editingProductId}`
        : `${apiBaseUrl}/api/products`;
      const method = editingProductId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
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

  async function handleDelete(product: ProductItem) {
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

  return (
    <>
      {/* Product Create / Edit Form */}
      <section className="admin-panel">
        <div className="admin-panel-header">
          <div>
            <h2 className="admin-panel-title">
              {editingProductId ? "Edit Product" : "Add New Product"}
            </h2>
            <p className="admin-panel-desc">
              {editingProductId
                ? `Editing product ID: ${editingProductId}`
                : "Upload garment images to Cloudinary and save to MongoDB."}
            </p>
          </div>
          {editingProductId && (
            <button
              type="button"
              onClick={resetForm}
              className="admin-secondary-btn"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="admin-form-grid">
            <div className="admin-field">
              <label htmlFor="prod-name" className="admin-label">
                Product Name *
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
                {PRODUCT_GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-field">
              <label htmlFor="prod-sizes" className="admin-label">
                Sizes (comma-separated)
              </label>
              <input
                id="prod-sizes"
                type="text"
                value={form.sizesText}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, sizesText: e.target.value }))
                }
                placeholder="S, M, L, XL"
                className="admin-input"
              />
            </div>

            <div className="admin-field">
              <label htmlFor="prod-colors" className="admin-label">
                Colors (comma-separated)
              </label>
              <input
                id="prod-colors"
                type="text"
                value={form.colorsText}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, colorsText: e.target.value }))
                }
                placeholder="Black, Lavender, Charcoal"
                className="admin-input"
              />
            </div>

            <div className="admin-field admin-field-full">
              <label htmlFor="prod-desc" className="admin-label">
                Description *
              </label>
              <textarea
                id="prod-desc"
                required
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Fabric details, fit notes, and try-on guidance..."
                className="admin-textarea"
              />
            </div>

            <div className="admin-field admin-field-full">
              <label htmlFor="prod-image-file" className="admin-label">
                Main Image Upload (JPG, PNG, WEBP, max 5MB) *
              </label>
              <div className="admin-upload-box">
                {form.image && (
                  <img
                    src={form.image}
                    alt={form.name || "Product preview"}
                    className="admin-preview-img"
                  />
                )}
                <div>
                  <input
                    id="prod-image-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingMain}
                    onChange={handleMainImageChange}
                  />
                  <p className="admin-hint">
                    {uploadingMain
                      ? "Uploading to Cloudinary..."
                      : "Select an image to upload automatically, or paste URL & public ID below."}
                  </p>
                </div>
              </div>
            </div>

            <div className="admin-field">
              <label htmlFor="prod-image-url" className="admin-label">
                Main Image URL *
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
                Cloudinary Public ID *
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

            {/* Color Variants Builder (uses unique variant.rowId as key) */}
            <div className="admin-field admin-field-full">
              <div className="admin-variants-box">
                <div className="admin-panel-header">
                  <div>
                    <span className="admin-label">
                      Color Variants ({form.colorVariants.length})
                    </span>
                    <p className="admin-hint">
                      Optional per-color garment images for variant switching
                      &amp; try-on.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="admin-secondary-btn"
                  >
                    + Add Variant
                  </button>
                </div>

                {form.colorVariants.map((variant: ColorVariantRow) => (
                  <div key={variant.rowId} className="admin-variant-row">
                    <input
                      type="text"
                      value={variant.color}
                      onChange={(e) =>
                        updateVariantField(
                          variant.rowId,
                          "color",
                          e.target.value,
                        )
                      }
                      placeholder="Color (e.g. Lavender)"
                      className="admin-input"
                    />
                    <input
                      type="text"
                      value={variant.image}
                      onChange={(e) =>
                        updateVariantField(
                          variant.rowId,
                          "image",
                          e.target.value,
                        )
                      }
                      placeholder="Variant Image URL"
                      className="admin-input"
                    />
                    <input
                      type="text"
                      value={variant.imagePublicId}
                      onChange={(e) =>
                        updateVariantField(
                          variant.rowId,
                          "imagePublicId",
                          e.target.value,
                        )
                      }
                      placeholder="Variant Public ID"
                      className="admin-input"
                    />
                    <div className="admin-row-actions">
                      <label className="admin-secondary-btn">
                        {uploadingVariantRowId === variant.rowId
                          ? "Uploading..."
                          : "Upload"}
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
                ))}
              </div>
            </div>
          </div>

          <div className="admin-form-actions">
            <button
              type="submit"
              disabled={saving || uploadingMain}
              className="admin-primary-btn"
            >
              {saving
                ? "Saving..."
                : editingProductId
                  ? "Update Product"
                  : "Create Product"}
            </button>
            {editingProductId && (
              <button
                type="button"
                onClick={resetForm}
                className="admin-secondary-btn"
              >
                Reset Form
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Catalog Table */}
      <section className="admin-panel">
        <div className="admin-panel-header">
          <div>
            <h2 className="admin-panel-title">
              Catalog Products ({filteredProducts.length})
            </h2>
            <p className="admin-panel-desc">
              Edit or delete products; deleting automatically cleans up
              Cloudinary assets.
            </p>
          </div>
        </div>

        <div className="admin-filter-row">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, category, or gender..."
            className="admin-input admin-filter-input"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="admin-select admin-filter-select"
          >
            <option value="All">All Categories</option>
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {loadingProducts ? (
          <LoadingSpinner label="Loading products..." />
        ) : filteredProducts.length === 0 ? (
          <p className="admin-subtext">No matching products found.</p>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Gender</th>
                    <th>Price</th>
                    <th>Variants</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedProducts.map((product) => (
                    <tr key={product._id}>
                      <td>
                        <img
                          src={product.image}
                          alt={product.name}
                          className="admin-thumb"
                        />
                      </td>
                      <td>
                        <strong>{product.name}</strong>
                      </td>
                      <td>{product.category}</td>
                      <td>{product.gender || "Unisex"}</td>
                      <td>₹{Number(product.price).toLocaleString("en-IN")}</td>
                      <td>{product.colorVariants?.length || 0}</td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            onClick={() => startEdit(product)}
                            className="admin-secondary-btn"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            className="admin-danger-btn"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={safePage}
              totalItems={filteredProducts.length}
              itemsPerPage={ADMIN_ITEMS_PER_PAGE}
              onPageChange={setCurrentPage}
              itemLabel="products"
            />
          </>
        )}
      </section>
    </>
  );
}
