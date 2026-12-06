"use client";

import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useState, Suspense, useEffect, useMemo, useCallback } from "react";
import type { Product } from "@/types/product";
import {
  ALL_VIRTUAL_MODELS,
  ModelGender,
  VIRTUAL_MODELS,
  VirtualModel,
} from "@/src/constant/VIrtualModels";
import {
  clearTryOnHistory,
  readTryOnHistory,
  saveTryOnHistoryItem,
  type TryOnHistoryItem,
} from "@/utils/TryOnHistory";
import { getAuthHeaders, getAuthToken } from "@/utils/auth";
import { getSwatchBackground } from "@/utils/colorSwatch";
import {
  FiCamera,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiDownload,
  FiPlus,
  FiRefreshCw,
  FiTrash2,
} from "react-icons/fi";
import { HiOutlineLightBulb, HiOutlineSparkles } from "react-icons/hi";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function normalizeImageUrl(url: string): string {
  return url.replace(/^http:\/\//i, "https://");
}

function TryOnContent() {
  const searchParams = useSearchParams();
  const productId = searchParams.get("productId");
  const sizeFromQuery = searchParams.get("size");
  const colorFromQuery = searchParams.get("color");

  const [selectedMode, setSelectedMode] = useState<"personal" | "virtual">(
    "personal",
  );
  const [selectedModelGender, setSelectedModelGender] =
    useState<ModelGender>("male");
  const [modelIndex, setModelIndex] = useState(0);
  const [selectedVirtualModel, setSelectedVirtualModel] = useState<
    string | null
  >(null);

  const [selectedSize, setSelectedSize] = useState<string | null>(
    sizeFromQuery,
  );
  const [selectedColor, setSelectedColor] = useState<string | null>(
    colorFromQuery,
  );

  const [lastUploadedFile, setLastUploadedFile] = useState<File | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);
  const [uploadedPhotoPublicId, setUploadedPhotoPublicId] = useState<
    string | null
  >(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState("");

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationMessage, setGenerationMessage] = useState("");
  const [generationError, setGenerationError] = useState("");
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(
    null,
  );
  const [tryOnHistory, setTryOnHistory] = useState<TryOnHistoryItem[]>([]);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productLoading, setProductLoading] = useState(true);
  const [productError, setProductError] = useState("");
  const [productReloadTick, setProductReloadTick] = useState(0);

  const currentModels = VIRTUAL_MODELS[selectedModelGender];
  const activeModel = currentModels[modelIndex] ?? currentModels[0];
  const selectedVirtualModelDetails = ALL_VIRTUAL_MODELS.find(
    (m) => m.id === selectedVirtualModel,
  );

  useEffect(() => {
    setSelectedSize(sizeFromQuery);
  }, [sizeFromQuery]);

  useEffect(() => {
    setSelectedColor(colorFromQuery);
  }, [colorFromQuery]);

  useEffect(() => {
    setTryOnHistory(readTryOnHistory());
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      if (!productId) {
        setSelectedProduct(null);
        setProductError(
          "No product was selected. Please choose a product first.",
        );
        setProductLoading(false);
        return;
      }

      try {
        setProductLoading(true);
        setProductError("");
        setSelectedProduct(null);

        const res = await fetch(`${API_BASE}/api/products/${productId}`, {
          signal: controller.signal,
        });
        const data = await res.json();

        if (!res.ok || !data.success || !data.data) {
          throw new Error(data.message || "Unable to find this product.");
        }

        const loadedProduct = data.data as Product;
        setSelectedProduct(loadedProduct);

        const variantColors =
          loadedProduct.colorVariants?.map((v) => v.color.trim()) ?? [];
        const fallbackColors = loadedProduct.colors?.map((c) => c.trim()) ?? [];
        const seenColors = new Set<string>();
        const allColors: string[] = [];

        for (const c of [...variantColors, ...fallbackColors]) {
          if (!c) continue;
          const key = c.toLowerCase();
          if (!seenColors.has(key)) {
            seenColors.add(key);
            allColors.push(c);
          }
        }

        setSelectedColor((prev) => {
          if (prev) {
            const exactOrCaseMatch = allColors.find(
              (c) => c.toLowerCase() === prev.trim().toLowerCase(),
            );
            if (exactOrCaseMatch) return exactOrCaseMatch;
          }
          return allColors[0] ?? null;
        });

        setSelectedSize((prev) => {
          if (!loadedProduct.sizes?.length) return prev;
          if (prev && loadedProduct.sizes.includes(prev)) return prev;
          return loadedProduct.sizes[0] ?? null;
        });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setProductError(
          err instanceof Error ? err.message : "Failed to load product.",
        );
      } finally {
        if (!controller.signal.aborted) setProductLoading(false);
      }
    })();

    return () => controller.abort();
  }, [productId, productReloadTick]);

  // Match the selected color against colorVariants first, with safe fallback.
  const activeVariant = useMemo(() => {
    if (!selectedProduct) return null;

    const variants = selectedProduct.colorVariants ?? [];
    if (selectedColor && variants.length > 0) {
      const matched = variants.find(
        (v) =>
          v.color.trim().toLowerCase() === selectedColor.trim().toLowerCase(),
      );
      if (matched) return matched;
    }

    return variants[0] ?? null;
  }, [selectedProduct, selectedColor]);

  const activeGarmentImage = useMemo(() => {
    const rawUrl = activeVariant?.image ?? selectedProduct?.image ?? "";
    return rawUrl ? normalizeImageUrl(rawUrl) : "";
  }, [activeVariant, selectedProduct]);

  const displayColor = selectedColor || activeVariant?.color || "Not selected";

  const availableColors = useMemo(() => {
    const fromVariants =
      selectedProduct?.colorVariants?.map((v) => v.color.trim()) ?? [];
    const fromColors = selectedProduct?.colors?.map((c) => c.trim()) ?? [];
    const seen = new Set<string>();
    const unique: string[] = [];

    for (const color of [...fromVariants, ...fromColors]) {
      if (!color) continue;
      const key = color.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(color);
      }
    }

    return unique;
  }, [selectedProduct]);

  const requiresSize = Boolean(selectedProduct?.sizes?.length);
  const requiresColor = availableColors.length > 0;
  const isSizeValid =
    !requiresSize ||
    Boolean(selectedSize && selectedProduct?.sizes?.includes(selectedSize));
  const isColorValid =
    !requiresColor ||
    Boolean(
      selectedColor &&
        availableColors.some(
          (c) => c.toLowerCase() === selectedColor.trim().toLowerCase(),
        ),
    );

  const sourceReady =
    selectedMode === "personal"
      ? Boolean(uploadedImage && uploadedPhotoUrl && !isUploadingPhoto)
      : Boolean(selectedVirtualModelDetails);

  const isReadyToGenerate = Boolean(
    sourceReady && selectedProduct && isSizeValid && isColorValid,
  );

  const status = isGenerating
    ? { label: "Generating your Try-On...", cls: "generating" }
    : generatedImageUrl
      ? { label: "Try-On ready", cls: "ready" }
      : generationError
        ? { label: "Generation failed", cls: "waiting" }
        : generationMessage
          ? { label: "Notice", cls: "prepared" }
          : isReadyToGenerate
            ? { label: "Ready to generate", cls: "ready" }
            : { label: "Waiting for required details", cls: "waiting" };

  const validationErrors = [
    selectedMode === "personal" && !uploadedImage
      ? "Please upload your photo to continue."
      : "",
    !productLoading && !selectedProduct
      ? "Please select a valid product first."
      : "",
    selectedProduct && requiresSize && !isSizeValid
      ? "Please select a valid product size."
      : "",
    selectedProduct && requiresColor && !isColorValid
      ? "Please select a valid product color."
      : "",
  ].filter(Boolean);

  const clearUploadedPhoto = () => {
    if (uploadedImage) URL.revokeObjectURL(uploadedImage);
    setLastUploadedFile(null);
    setUploadedImage(null);
    setUploadedPhotoUrl(null);
    setUploadedPhotoPublicId(null);
    setPhotoUploadError("");
    setGenerationMessage("");
    setGenerationError("");
  };

  const uploadPhotoFile = useCallback(async (file: File) => {
    const formData = new FormData();
    formData.append("photo", file);

    try {
      setIsUploadingPhoto(true);
      setPhotoUploadError("");
      setGenerationError("");

      const res = await fetch(`${API_BASE}/api/upload/user-photo`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Photo upload failed.");
      }
      setUploadedPhotoUrl(data.image.url);
      setUploadedPhotoPublicId(data.image.public_id);
    } catch (err) {
      setPhotoUploadError(
        err instanceof Error ? err.message : "Photo upload failed.",
      );
    } finally {
      setIsUploadingPhoto(false);
    }
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setPhotoUploadError("Only JPG, PNG and WEBP images are allowed!");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setPhotoUploadError("Image size must not exceed 5 MB.");
      return;
    }

    if (uploadedImage) URL.revokeObjectURL(uploadedImage);
    setLastUploadedFile(file);
    setUploadedImage(URL.createObjectURL(file));
    setUploadedPhotoUrl(null);
    setUploadedPhotoPublicId(null);
    setPhotoUploadError("");
    setGenerationMessage("");
    setGenerationError("");

    await uploadPhotoFile(file);
  };

  const handleRetryPhotoUpload = async () => {
    if (!lastUploadedFile || isUploadingPhoto) return;
    await uploadPhotoFile(lastUploadedFile);
  };

  const handleGenerateTryOn = async () => {
    const personImageUrl =
      selectedMode === "personal"
        ? uploadedPhotoUrl
        : selectedVirtualModelDetails?.image;
    if (
      !isReadyToGenerate ||
      !selectedProduct ||
      !personImageUrl ||
      !activeGarmentImage
    ) {
      return;
    }

    setIsGenerating(true);
    setGenerationMessage("");
    setGenerationError("");
    setGeneratedImageUrl(null);

    try {
      // Build a detailed garment description for IDM-VTON.
      const garmentDescription = [
        `${selectedProduct.name} (${selectedProduct.category})${
          selectedProduct.gender ? ` for ${selectedProduct.gender}` : ""
        }${displayColor !== "Not selected" ? `, in ${displayColor}` : ""}.`,
        selectedProduct.description.trim(),
      ]
        .filter(Boolean)
        .join(" ");

      const res = await fetch(`${API_BASE}/api/tryon`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personImageUrl,
          garmentImageUrl: activeGarmentImage,
          garmentCategory: selectedProduct.category,
          garmentDescription,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success || !data.imageUrl) {
        throw new Error(data.message || "Virtual Try-On generation failed.");
      }

      const normalizedResultUrl = normalizeImageUrl(data.imageUrl);
      setGeneratedImageUrl(normalizedResultUrl);

      setGenerationMessage(
        "Your virtual try-on has been generated successfully!",
      );

      const updatedHistory = saveTryOnHistoryItem({
        productId: selectedProduct._id,
        productName: selectedProduct.name,
        productCategory: selectedProduct.category,
        price: selectedProduct.price,
        color: displayColor !== "Not selected" ? displayColor : null,
        size: selectedSize || null,
        garmentImageUrl: activeGarmentImage,
        sourceMode: selectedMode,
        sourceLabel:
          selectedMode === "personal"
            ? "Personal Photo"
            : (selectedVirtualModelDetails?.id ?? "AI Virtual Model"),
        resultImageUrl: normalizedResultUrl,
      });
      setTryOnHistory(updatedHistory);

      // Persist look to backend history for signed-in users
      if (getAuthToken()) {
        try {
          await fetch(`${API_BASE}/api/tryon-history`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...getAuthHeaders(),
            },
            body: JSON.stringify({
              productId: selectedProduct._id,
              productName: selectedProduct.name,
              color: displayColor !== "Not selected" ? displayColor : "",
              size: selectedSize || "",
              garmentImageUrl: activeGarmentImage,
              resultImageUrl: normalizedResultUrl,
            }),
          });
        } catch {
          // Keep local try-on result usable if cloud history sync fails
        }
      }
    } catch (err) {
      setGenerationError(
        err instanceof Error
          ? err.message
          : "Something went wrong while generating your Try-On.",
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleResetTryOn = () => {
    if (isGenerating) return;
    clearUploadedPhoto();
    setSelectedVirtualModel(null);
    setModelIndex(0);
    setGeneratedImageUrl(null);
    setGenerationError("");
  };

  const handleDownloadResult = async () => {
    if (!generatedImageUrl) return;
    try {
      const res = await fetch(generatedImageUrl);
      if (!res.ok) throw new Error("Download failed.");
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = "virtual-ai-tryon-result.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setGenerationError("Unable to download the image. Please try again.");
    }
  };

  const handleClearHistory = () => {
    clearTryOnHistory();
    setTryOnHistory([]);
  };

  const previewImageSrc =
    selectedMode === "personal"
      ? uploadedImage
      : (selectedVirtualModelDetails?.image ?? null);

  return (
    <main className="try-on-page">
      <div className="try-on-header">
        <Link href="/explore" className="back-to-explore">
          <FiChevronsLeft aria-hidden="true" /> Back to Explore
        </Link>
        <h1>Virtual AI Try-On</h1>
        <p>
          Experience your style before you buy. Upload your photo or pick an AI
          model and preview your look before you buy.
        </p>
      </div>

      <section className="try-on-container">
        <section className="try-on-mode">
          <h2>Choose Your Try-On Mode</h2>
          <div className="mode-options">
            <button
              type="button"
              className={selectedMode === "personal" ? "active" : ""}
              onClick={() => setSelectedMode("personal")}
            >
              Personal Photo
            </button>
            <button
              type="button"
              className={selectedMode === "virtual" ? "active" : ""}
              onClick={() => setSelectedMode("virtual")}
            >
              AI Virtual Model
            </button>
          </div>
        </section>

        <div className="try-on-product">
          <h2>Selected Product</h2>
          {productLoading ? (
            <div className="selected-product-placeholder">
              <p>Loading selected product...</p>
            </div>
          ) : selectedProduct ? (
            <div className="selected-product-card">
              {activeGarmentImage !== "" && (
                <Image
                  key={activeGarmentImage}
                  src={activeGarmentImage}
                  alt={
                    displayColor !== "Not selected"
                      ? `${selectedProduct.name} - ${displayColor}`
                      : selectedProduct.name
                  }
                  width={300}
                  height={350}
                  className="selected-product-image"
                />
              )}
              <div className="selected-product-info">
                <h3>{selectedProduct.name}</h3>
                <p>{selectedProduct.category}</p>
                <h4>₹{selectedProduct.price.toLocaleString("en-IN")}</h4>

                {availableColors.length > 0 && (
                  <div className="try-on-inline-switcher">
                    <span className="try-on-inline-label">
                      Color: <strong>{displayColor}</strong>
                    </span>
                    <div
                      className="try-on-color-swatches"
                      role="group"
                      aria-label="Switch product color"
                    >
                      {availableColors.map((color) => {
                        const isActive =
                          selectedColor?.trim().toLowerCase() ===
                          color.toLowerCase();
                        return (
                          <button
                            key={color}
                            type="button"
                            className={`try-on-color-swatch ${isActive ? "active" : ""}`}
                            style={{ background: getSwatchBackground(color) }}
                            title={color}
                            aria-label={`Select color ${color}`}
                            aria-pressed={isActive}
                            disabled={isGenerating}
                            onClick={() => {
                              setSelectedColor(color);
                              setGenerationError("");
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedProduct.sizes && selectedProduct.sizes.length > 0 && (
                  <div className="try-on-inline-switcher">
                    <span className="try-on-inline-label">
                      Size: <strong>{selectedSize || "Not selected"}</strong>
                    </span>
                    <div
                      className="try-on-size-pills"
                      role="group"
                      aria-label="Switch product size"
                    >
                      {selectedProduct.sizes.map((size) => {
                        const isActive = selectedSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            className={`try-on-size-pill ${isActive ? "active" : ""}`}
                            aria-pressed={isActive}
                            disabled={isGenerating}
                            onClick={() => {
                              setSelectedSize(size);
                              setGenerationError("");
                            }}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="selected-product-placeholder">
              <p>
                {productError ||
                  "No product selected. Please choose a product first."}
              </p>
              <div className="photo-action-buttons">
                {productId && (
                  <button
                    type="button"
                    className="upload-photo-btn"
                    onClick={() => setProductReloadTick((t) => t + 1)}
                  >
                    <FiRefreshCw aria-hidden="true" /> Retry Loading
                  </button>
                )}
                <Link href="/explore" className="remove-photo-btn">
                  Browse Products
                </Link>
              </div>
            </div>
          )}
        </div>

        {selectedMode === "personal" ? (
          <div className="try-on-upload">
            <h2>Upload Your Photo</h2>
            <div className="upload-placeholder">
              <input
                type="file"
                id="photo-upload"
                accept="image/png, image/jpeg, image/webp"
                onChange={handleImageUpload}
                onClick={(e) => {
                  e.currentTarget.value = "";
                }}
                hidden
              />
              {uploadedImage ? (
                <>
                  <img
                    src={uploadedImage}
                    alt="Uploaded preview"
                    className="uploaded-photo-preview"
                  />
                  <p>
                    {isUploadingPhoto
                      ? "Uploading your photo to Cloudinary..."
                      : uploadedPhotoUrl
                        ? "Photo uploaded successfully!"
                        : "Photo preview ready. Upload failed or incomplete."}
                  </p>
                  {photoUploadError && (
                    <p className="try-on-validation-message">
                      {photoUploadError}
                    </p>
                  )}
                  <div className="photo-action-buttons">
                    {!uploadedPhotoUrl &&
                      !isUploadingPhoto &&
                      lastUploadedFile && (
                        <button
                          type="button"
                          className="upload-photo-btn"
                          onClick={handleRetryPhotoUpload}
                        >
                          Retry Upload
                        </button>
                      )}
                    <label htmlFor="photo-upload" className="upload-photo-btn">
                      Change Photo
                    </label>
                    <button
                      type="button"
                      className="remove-photo-btn"
                      onClick={clearUploadedPhoto}
                    >
                      Remove Photo
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="upload-icon">
                    <FiPlus aria-hidden="true" />
                  </div>
                  <h3>Upload Your Image</h3>
                  <p>Select a photo to start your virtual try-on experience.</p>
                  <label htmlFor="photo-upload" className="upload-photo-btn">
                    Choose Photo
                  </label>
                  <span>PNG, JPG or JPEG</span>
                  <p className="upload-guidance-text">
                    <HiOutlineLightBulb aria-hidden="true" /> Use a clear,
                    well-lit photo. Keep your full body visible for clothing
                    try-on.
                  </p>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="virtual-model-section">
            <h2>Choose Your AI Virtual Model</h2>
            <div className="virtual-model-panel">
              <div className="model-gender-options">
                {(["male", "female"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={selectedModelGender === g ? "active" : ""}
                    onClick={() => {
                      setSelectedModelGender(g);
                      setModelIndex(0);
                    }}
                  >
                    {g === "male" ? "Male" : "Female"}
                  </button>
                ))}
              </div>

              <div className="virtual-model-carousel">
                <button
                  type="button"
                  className="model-nav-btn"
                  aria-label="Previous model"
                  onClick={() =>
                    setModelIndex(
                      (i) =>
                        (i - 1 + currentModels.length) % currentModels.length,
                    )
                  }
                >
                  <FiChevronLeft aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className={
                    selectedVirtualModel === activeModel.id
                      ? "virtual-model-card selected"
                      : "virtual-model-card"
                  }
                  onClick={() =>
                    setSelectedVirtualModel((prev) =>
                      prev === activeModel.id ? null : activeModel.id,
                    )
                  }
                >
                  <div className="virtual-model-image-wrap">
                    <img
                      src={activeModel.image}
                      alt={activeModel.id}
                      className="virtual-model-image"
                    />
                  </div>
                  <div className="virtual-model-meta">
                    <span className="virtual-model-name">{activeModel.id}</span>
                    {selectedVirtualModel === activeModel.id ? (
                      <span className="model-selected-label">Selected</span>
                    ) : (
                      <span className="model-unselected-hint">Select</span>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  className="model-nav-btn"
                  aria-label="Next model"
                  onClick={() =>
                    setModelIndex((i) => (i + 1) % currentModels.length)
                  }
                >
                  <FiChevronRight aria-hidden="true" />
                </button>
              </div>

              <div className="model-carousel-dots">
                {currentModels.map((model: VirtualModel, idx: number) => (
                  <button
                    key={model.id}
                    type="button"
                    aria-label={`View ${model.id}`}
                    className={
                      idx === modelIndex ? "model-dot active" : "model-dot"
                    }
                    onClick={() => {
                      setModelIndex(idx);
                      setSelectedVirtualModel(model.id);
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="try-on-summary-section">
        <h2>Review Your Try-On</h2>
        <div className="try-on-summary-card">
          <p>
            <strong>Photo:</strong>{" "}
            {selectedMode === "personal"
              ? uploadedImage
                ? "Personal Photo"
                : "No photo uploaded"
              : selectedVirtualModelDetails
                ? "AI Virtual Model"
                : "No model selected"}
          </p>
          {selectedMode === "virtual" && selectedVirtualModelDetails && (
            <>
              <p>
                <strong>Model:</strong> {selectedVirtualModelDetails.id}
              </p>
              <p>
                <strong>Gender:</strong>{" "}
                {selectedModelGender === "male" ? "Male" : "Female"}
              </p>
            </>
          )}
          <p>
            <strong>Product:</strong>{" "}
            {selectedProduct ? selectedProduct.name : "No product selected"}
          </p>
          {requiresSize && (
            <p>
              <strong>Size:</strong> {selectedSize || "Not selected"}
            </p>
          )}
          {requiresColor && (
            <p>
              <strong>Color:</strong> {displayColor}
            </p>
          )}
        </div>
      </section>

      <section className="generate-try-on-section">
        <button
          type="button"
          className="generate-try-on-btn"
          onClick={handleGenerateTryOn}
          disabled={!isReadyToGenerate || isGenerating}
        >
          {isGenerating ? (
            <>
              <span className="try-on-spinner" />
              Generating your virtual try-on...
            </>
          ) : generationError ? (
            "Retry Generate Try-On"
          ) : (
            "Generate Try-On"
          )}
        </button>

        <button
          type="button"
          className="reset-try-on-btn"
          onClick={handleResetTryOn}
          disabled={isGenerating}
        >
          Reset Try-On
        </button>

        {generationError && (
          <p className="try-on-validation-message">{generationError}</p>
        )}

        {generationMessage && (
          <p className="generation-success-message">{generationMessage}</p>
        )}

        {validationErrors.map((msg) => (
          <p key={msg} className="try-on-validation-message">
            {msg}
          </p>
        ))}
      </section>

      <section className="try-on-result-section">
        <div className={`try-on-status ${status.cls}`}>
          <span className="status-dot" />
          <p>{status.label}</p>
        </div>

        <h2>Your Try-On Result</h2>

        <div className="try-on-comparison">
          <div className="comparison-card">
            <h3>Original Photo</h3>
            <div className="comparison-image">
              {previewImageSrc ? (
                <img src={previewImageSrc} alt="Selected try-on source" />
              ) : (
                <div className="comparison-placeholder">
                  <span>
                    <FiCamera aria-hidden="true" />
                  </span>
                  <p>Your uploaded photo will appear here.</p>
                </div>
              )}
            </div>
          </div>

          <div className="comparison-card">
            <h3>Virtual Try-On Result</h3>
            <div
              className={
                isGenerating
                  ? "comparison-image is-scanning"
                  : "comparison-image"
              }
            >
              {generatedImageUrl ? (
                <img
                  src={generatedImageUrl}
                  alt="AI-generated virtual try-on result"
                />
              ) : (
                <div className="comparison-placeholder">
                  <span>
                    <HiOutlineSparkles aria-hidden="true" />
                  </span>
                  <p>
                    {isGenerating
                      ? "Generating your virtual try-on..."
                      : "Your virtual try-on result will appear here."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="download-result-section">
        <button
          type="button"
          className="download-result-btn"
          disabled={!generatedImageUrl}
          onClick={handleDownloadResult}
        >
          <FiDownload aria-hidden="true" /> Download Try-On Result
        </button>
        <p>
          {generatedImageUrl
            ? "Your generated Try-On image is ready to download."
            : "Generate your virtual try-on first to download the result."}
        </p>
      </div>

      {tryOnHistory.length > 0 && (
        <section className="try-on-history-section">
          <div className="try-on-history-header">
            <h2>Recent Try-Ons</h2>
            <div className="photo-action-buttons">
              <Link href="/tryonhistory" className="upload-photo-btn">
                Saved Gallery
              </Link>
              <button
                type="button"
                className="clear-history-btn"
                onClick={handleClearHistory}
              >
                <FiTrash2 aria-hidden="true" /> Clear History
              </button>
            </div>
          </div>

          <div className="try-on-history-grid">
            {tryOnHistory.map((item) => (
              <button
                key={item.id}
                type="button"
                className="try-on-history-card"
                onClick={() => {
                  setGeneratedImageUrl(item.resultImageUrl);
                  setGenerationError("");
                  setGenerationMessage(
                    `Loaded saved try-on for ${item.productName}${item.color ? ` (${item.color})` : ""}.`,
                  );
                }}
              >
                <img
                  src={item.resultImageUrl}
                  alt={`${item.productName} try-on`}
                  className="try-on-history-thumb"
                />
                <div className="try-on-history-meta">
                  <strong>{item.productName}</strong>
                  <span>
                    {[item.color, item.size, item.sourceLabel]
                      .filter(Boolean)
                      .join(" • ")}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default function TryOnPage() {
  return (
    <Suspense
      fallback={
        <main className="try-on-page">
          <p>Loading Try-On workspace...</p>
        </main>
      }
    >
      <TryOnContent />
    </Suspense>
  );
}