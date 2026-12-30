"use client";

import { useSearchParams } from "next/navigation";
import { useState, Suspense, useEffect, useMemo, useCallback } from "react";
import type { Product } from "@/types/product";
import { ALL_VIRTUAL_MODELS, ModelGender } from "@/src/constant/VirtualModel";
import {
  clearTryOnHistory,
  readTryOnHistory,
  saveTryOnHistoryItem,
  type TryOnHistoryItem,
} from "@/utils/TryOnHistory";
import { getAuthHeaders, getAuthToken } from "@/utils/auth";
import {
  getUniqueProductColors,
  normalizeImageUrl,
  resolveActiveColorVariant,
} from "@/utils/tryOnCatalog";
import TryOnProductPanel from "@/components/try-on/TryOnProductPanel";
import TryOnResultSection from "@/components/try-on/TryOnResultSection";
import TryOnRecentHistory from "@/components/try-on/TryOnRecentHistory";
import TryOnSourceSection from "@/components/try-on/TryOnSourceSection";
import BackButton from "@/components/ui/BackButton";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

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
  const [photoAccessToken, setPhotoAccessToken] = useState<string | null>(null);
  const [, setUploadedPhotoPublicId] = useState<string | null>(null);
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

  const selectedVirtualModelDetails = ALL_VIRTUAL_MODELS.find(
    (m) => m.id === selectedVirtualModel,
  );

  // Sync query parameters without updating state synchronously in the effect.
  useEffect(() => {
    let isActive = true;

    Promise.resolve().then(() => {
      if (isActive) {
        setSelectedSize(sizeFromQuery);
      }
    });

    return () => {
      isActive = false;
    };
  }, [sizeFromQuery]);

  useEffect(() => {
    let isActive = true;

    Promise.resolve().then(() => {
      if (isActive) {
        setSelectedColor(colorFromQuery);
      }
    });

    return () => {
      isActive = false;
    };
  }, [colorFromQuery]);

  // Load locally saved try-on history.
  useEffect(() => {
    let isActive = true;

    Promise.resolve().then(() => {
      if (isActive) {
        setTryOnHistory(readTryOnHistory());
      }
    });

    return () => {
      isActive = false;
    };
  }, []);

  // Load the selected product.
  useEffect(() => {
    const controller = new AbortController();

    const loadProduct = async () => {
      // Defer state updates until after the effect's synchronous execution.
      await Promise.resolve();

      if (controller.signal.aborted) return;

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

        if (controller.signal.aborted) return;

        const loadedProduct = data.data as Product;

        setSelectedProduct(loadedProduct);

        const allColors = getUniqueProductColors(loadedProduct);

        setSelectedColor((prev) => {
          if (prev) {
            const match = allColors.find(
              (color) => color.toLowerCase() === prev.trim().toLowerCase(),
            );

            if (match) return match;
          }

          return allColors[0] ?? null;
        });

        setSelectedSize((prev) => {
          if (!loadedProduct.sizes?.length) return prev;

          if (prev && loadedProduct.sizes.includes(prev)) {
            return prev;
          }

          return loadedProduct.sizes[0] ?? null;
        });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setProductError(
          err instanceof Error ? err.message : "Failed to load product.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setProductLoading(false);
        }
      }
    };

    void loadProduct();

    return () => {
      controller.abort();
    };
  }, [productId, productReloadTick]);

  const activeVariant = useMemo(
    () => resolveActiveColorVariant(selectedProduct, selectedColor),
    [selectedProduct, selectedColor],
  );

  const activeGarmentImage = useMemo(() => {
    const rawUrl = activeVariant?.image ?? selectedProduct?.image ?? "";
    return rawUrl ? normalizeImageUrl(rawUrl) : "";
  }, [activeVariant, selectedProduct]);

  const displayColor = selectedColor || activeVariant?.color || "Not selected";

  const availableColors = useMemo(
    () => getUniqueProductColors(selectedProduct),
    [selectedProduct],
  );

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
        (color) => color.toLowerCase() === selectedColor.trim().toLowerCase(),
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
    setPhotoAccessToken(null);
    setUploadedPhotoPublicId(null);
    setPhotoUploadError("");
    setGenerationMessage("");
    setGenerationError("");
  };

  const uploadPhotoFile = useCallback(async (file: File) => {
    if (!getAuthToken()) {
      setPhotoUploadError("Please sign in to upload a personal photo.");
      return;
    }

    const formData = new FormData();
    formData.append("photo", file);

    try {
      setIsUploadingPhoto(true);
      setPhotoUploadError("");
      setGenerationError("");

      const res = await fetch(`${API_BASE}/api/upload/user-photo`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Photo upload failed.");
      }

      setUploadedPhotoUrl(data.image.url);
      setPhotoAccessToken(data.photoAccessToken);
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

    if (!getAuthToken()) {
      setPhotoUploadError("Please sign in to upload a personal photo.");
      return;
    }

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
    setPhotoAccessToken(null);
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
        headers: {
          "Content-Type": "application/json",
          ...(selectedMode === "personal" ? getAuthHeaders() : {}),
        },
        body: JSON.stringify({
          personImageUrl,
          garmentImageUrl: activeGarmentImage,
          garmentCategory: selectedProduct.category,
          garmentDescription,
          ...(selectedMode === "personal" ? { personPhotoAccessToken: photoAccessToken } : {}),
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
          // Keep local try-on result usable if cloud history sync fails.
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

  const handleSelectHistoryItem = (item: TryOnHistoryItem) => {
    setGeneratedImageUrl(item.resultImageUrl);
    setGenerationError("");

    setGenerationMessage(
      `Loaded saved try-on for ${item.productName}${
        item.color ? ` (${item.color})` : ""
      }.`,
    );
  };

  const previewImageSrc =
    selectedMode === "personal"
      ? uploadedImage
      : (selectedVirtualModelDetails?.image ?? null);

  return (
    <main className="try-on-page">
      <div className="try-on-header">
        <BackButton href="/explore" label="Back to Explore" />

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

        <div className="try-on-panels">
        <TryOnProductPanel
          productId={productId}
          product={selectedProduct}
          loading={productLoading}
          error={productError}
          activeGarmentImage={activeGarmentImage}
          displayColor={displayColor}
          availableColors={availableColors}
          selectedColor={selectedColor}
          selectedSize={selectedSize}
          isGenerating={isGenerating}
          onSelectColor={(color: string) => {
            setSelectedColor(color);
            setGenerationError("");
          }}
          onSelectSize={(size: string) => {
            setSelectedSize(size);
            setGenerationError("");
          }}
          onRetryLoad={() => setProductReloadTick((t) => t + 1)}
        />

        <TryOnSourceSection
          selectedMode={selectedMode}
          uploadedImage={uploadedImage}
          uploadedPhotoUrl={uploadedPhotoUrl}
          isUploadingPhoto={isUploadingPhoto}
          photoUploadError={photoUploadError}
          lastUploadedFile={lastUploadedFile}
          onImageFile={handleImageUpload}
          onRetryPhotoUpload={handleRetryPhotoUpload}
          onClearUploadedPhoto={clearUploadedPhoto}
          selectedModelGender={selectedModelGender}
          onChangeModelGender={setSelectedModelGender}
          modelIndex={modelIndex}
          onChangeModelIndex={setModelIndex}
          selectedVirtualModel={selectedVirtualModel}
          onSelectVirtualModel={setSelectedVirtualModel}
        />
        </div>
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

      <TryOnResultSection
        status={status}
        previewImageSrc={previewImageSrc}
        generatedImageUrl={generatedImageUrl}
        isGenerating={isGenerating}
        onDownloadResult={handleDownloadResult}
      />

      <TryOnRecentHistory
        items={tryOnHistory}
        onSelectItem={handleSelectHistoryItem}
        onClearHistory={handleClearHistory}
      />
    </main>
  );
}

export default function TryOnPage() {
  return (
    <Suspense
      fallback={
        <main className="try-on-page">
          <LoadingSpinner label="Loading Try-On workspace..." />
        </main>
      }
    >
      <TryOnContent />
    </Suspense>
  );
}
