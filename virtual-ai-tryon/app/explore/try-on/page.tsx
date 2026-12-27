"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import type { Product, ProductsApiResponse } from "@/types/product";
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
import TryOnResultSection from "@/components/try-on/TryOnResultSection";
import TryOnRecentHistory from "@/components/try-on/TryOnRecentHistory";
import TryOnSourceSection from "@/components/try-on/TryOnSourceSection";
import BackButton from "@/components/ui/BackButton";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/ui/Reveal";
import { Button } from "@/components/ui/button";
import TryOnGarmentLibrary from "@/components/try-on/TryOnGarmentLibrary";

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
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [catalogReloadTick, setCatalogReloadTick] = useState(0);

  const selectedVirtualModelDetails = ALL_VIRTUAL_MODELS.find(
    (model) => model.id === selectedVirtualModel,
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) setSelectedSize(sizeFromQuery);
    });
    return () => {
      active = false;
    };
  }, [sizeFromQuery]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) setSelectedColor(colorFromQuery);
    });
    return () => {
      active = false;
    };
  }, [colorFromQuery]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) setTryOnHistory(readTryOnHistory());
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const loadCatalog = async () => {
      try {
        setCatalogLoading(true);
        setCatalogError("");
        const response = await fetch(`${API_BASE}/api/products`, {
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error("Unable to load the garment collection.");
        const result: ProductsApiResponse = await response.json();
        if (!result.success || !Array.isArray(result.data))
          throw new Error("The garment collection could not be read.");
        if (!controller.signal.aborted) setCatalogProducts(result.data);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setCatalogError(
          error instanceof Error ? error.message : "Unable to load garments.",
        );
      } finally {
        if (!controller.signal.aborted) setCatalogLoading(false);
      }
    };
    void loadCatalog();
    return () => controller.abort();
  }, [catalogReloadTick]);

  useEffect(() => {
    const controller = new AbortController();
    const loadProduct = async () => {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      if (!productId) {
        setProductLoading(false);
        setProductError("Choose a garment from the collection to begin.");
        return;
      }
      try {
        setProductLoading(true);
        setProductError("");
        const response = await fetch(`${API_BASE}/api/products/${productId}`, {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok || !data.success || !data.data)
          throw new Error(data.message || "Unable to find this product.");
        if (controller.signal.aborted) return;
        const loadedProduct = data.data as Product;
        setSelectedProduct(loadedProduct);
        const colors = getUniqueProductColors(loadedProduct);
        setSelectedColor((previous) => {
          if (previous) {
            const match = colors.find(
              (color) => color.toLowerCase() === previous.trim().toLowerCase(),
            );
            if (match) return match;
          }
          return colors[0] ?? null;
        });
        setSelectedSize((previous) =>
          loadedProduct.sizes?.length
            ? previous && loadedProduct.sizes.includes(previous)
              ? previous
              : (loadedProduct.sizes[0] ?? null)
            : previous,
        );
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setProductError(
          error instanceof Error ? error.message : "Failed to load product.",
        );
      } finally {
        if (!controller.signal.aborted) setProductLoading(false);
      }
    };
    void loadProduct();
    return () => controller.abort();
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
    sourceReady &&
    selectedProduct &&
    isSizeValid &&
    isColorValid &&
    activeGarmentImage,
  );

  const status = isGenerating
    ? { label: "Generating your look", cls: "generating" }
    : generatedImageUrl
      ? { label: "Your look is ready", cls: "ready" }
      : generationError
        ? { label: "Generation failed", cls: "waiting" }
        : generationMessage
          ? { label: "Session updated", cls: "prepared" }
          : isReadyToGenerate
            ? { label: "Ready to generate", cls: "ready" }
            : { label: "Waiting for details", cls: "waiting" };

  const validationErrors = [
    selectedMode === "personal" && !uploadedImage
      ? "Upload a photo or switch to an AI model."
      : "",
    selectedMode === "personal" &&
    uploadedImage &&
    !uploadedPhotoUrl &&
    !isUploadingPhoto
      ? "Your photo has not finished uploading. Retry the upload."
      : "",
    !selectedProduct && !productLoading
      ? "Select a garment from the collection."
      : "",
    selectedProduct && requiresSize && !isSizeValid
      ? "Choose a valid garment size."
      : "",
    selectedProduct && requiresColor && !isColorValid
      ? "Choose a valid garment color."
      : "",
  ].filter(Boolean);

  const uploadPhotoFile = useCallback(async (file: File) => {
    const formData = new FormData();
    formData.append("photo", file);
    try {
      setIsUploadingPhoto(true);
      setPhotoUploadError("");
      setGenerationError("");
      const response = await fetch(`${API_BASE}/api/upload/user-photo`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: formData,
      });
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Photo upload failed.");
      setUploadedPhotoUrl(data.image.url);
      setUploadedPhotoPublicId(data.image.public_id);
    } catch (error) {
      setPhotoUploadError(
        error instanceof Error ? error.message : "Photo upload failed.",
      );
    } finally {
      setIsUploadingPhoto(false);
    }
  }, []);

  const handleImageFile = useCallback(
    async (file: File) => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setPhotoUploadError("Only JPG, PNG and WEBP images are allowed.");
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
      setGeneratedImageUrl(null);
      await uploadPhotoFile(file);
    },
    [uploadedImage, uploadPhotoFile],
  );

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (file) await handleImageFile(file);
  };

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

  const handleRetryPhotoUpload = async () => {
    if (!lastUploadedFile || isUploadingPhoto) return;
    await uploadPhotoFile(lastUploadedFile);
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setProductLoading(false);
    setProductError("");
    const colors = getUniqueProductColors(product);
    setSelectedColor(
      (previous) =>
        colors.find(
          (color) => color.toLowerCase() === previous?.toLowerCase(),
        ) ??
        colors[0] ??
        null,
    );
    setSelectedSize((previous) =>
      product.sizes?.includes(previous || "")
        ? previous
        : (product.sizes?.[0] ?? null),
    );
    setGenerationError("");
    setGenerationMessage("");
    setGeneratedImageUrl(null);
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
    )
      return;

    setIsGenerating(true);
    setGenerationMessage("");
    setGenerationError("");
    setGeneratedImageUrl(null);

    try {
      const garmentDescription = [
        `${selectedProduct.name} (${selectedProduct.category})${selectedProduct.gender ? ` for ${selectedProduct.gender}` : ""}${displayColor !== "Not selected" ? `, in ${displayColor}` : ""}.`,
        selectedProduct.description.trim(),
      ]
        .filter(Boolean)
        .join(" ");

      const response = await fetch(`${API_BASE}/api/tryon`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personImageUrl,
          productId: selectedProduct._id,
          selectedColor: displayColor !== "Not selected" ? displayColor : "",
          garmentImageUrl: activeGarmentImage,
          garmentCategory: selectedProduct.category,
          garmentDescription,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success || !data.imageUrl)
        throw new Error(data.message || "Virtual Try-On generation failed.");

      const normalizedResultUrl = normalizeImageUrl(data.imageUrl);
      setGeneratedImageUrl(normalizedResultUrl);
      setGenerationMessage(
        "Your virtual try-on has been generated successfully.",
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
          // The local result remains available when cloud history sync is unavailable.
        }
      }
    } catch (error) {
      setGenerationError(
        error instanceof Error
          ? error.message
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
      const response = await fetch(generatedImageUrl);
      if (!response.ok) throw new Error("Download failed.");
      const objectUrl = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = "virtual-ai-tryon-result.png";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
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
      `Loaded saved try-on for ${item.productName}${item.color ? ` (${item.color})` : ""}.`,
    );
  };

  const previewImageSrc =
    selectedMode === "personal"
      ? uploadedImage
      : (selectedVirtualModelDetails?.image ?? null);

  return (
    <main className="try-on-page">
      <Container size="wide">
        <header className="try-on-header">
          <BackButton href="/explore" label="Back to Explore" />
          <SectionHeading
            eyebrow="VIRTUAL FITTING ROOM"
            title="Find your next look."
            description="Choose your model, explore the collection and see how each piece comes together."
            align="start"
          />
        </header>

        <div className="tryon-workspace-intro">
          <div>
            <span className="tryon-live-indicator" />{" "}
            <span>STUDIO WORKSPACE</span>
          </div>
          <p>Changes stay in this session until you generate a look.</p>
        </div>

        <div className="try-on-container">
          <Reveal delay={0.04} duration={0.65} distance={18}>
            <aside className="tryon-workspace-panel tryon-source-column">
              <div className="try-on-mode">
                <span className="tryon-panel-kicker">START WITH</span>
                <div
                  className="mode-options"
                  role="group"
                  aria-label="Choose try-on mode"
                >
                  <button
                    type="button"
                    className={selectedMode === "personal" ? "active" : ""}
                    aria-pressed={selectedMode === "personal"}
                    onClick={() => setSelectedMode("personal")}
                  >
                    My photo
                  </button>
                  <button
                    type="button"
                    className={selectedMode === "virtual" ? "active" : ""}
                    aria-pressed={selectedMode === "virtual"}
                    onClick={() => setSelectedMode("virtual")}
                  >
                    AI model
                  </button>
                </div>
              </div>
              <TryOnSourceSection
                selectedMode={selectedMode}
                uploadedImage={uploadedImage}
                uploadedPhotoUrl={uploadedPhotoUrl}
                isUploadingPhoto={isUploadingPhoto}
                photoUploadError={photoUploadError}
                lastUploadedFile={lastUploadedFile}
                onImageUpload={handleImageUpload}
                onImageFile={handleImageFile}
                onRetryPhotoUpload={handleRetryPhotoUpload}
                onClearUploadedPhoto={clearUploadedPhoto}
                selectedModelGender={selectedModelGender}
                onChangeModelGender={setSelectedModelGender}
                modelIndex={modelIndex}
                onChangeModelIndex={setModelIndex}
                selectedVirtualModel={selectedVirtualModel}
                onSelectVirtualModel={setSelectedVirtualModel}
              />
              <TryOnRecentHistory
                items={tryOnHistory}
                onSelectItem={handleSelectHistoryItem}
                onClearHistory={handleClearHistory}
              />
            </aside>
          </Reveal>

          <Reveal delay={0.12} duration={0.75} distance={22}>
            <section className="tryon-workspace-panel tryon-preview-column">
              <TryOnResultSection
                status={status}
                previewImageSrc={previewImageSrc}
                generatedImageUrl={generatedImageUrl}
                isGenerating={isGenerating}
                onDownloadResult={handleDownloadResult}
              />
              <div className="tryon-generation-controls">
                <div className="tryon-generation-copy">
                  <span className="tryon-panel-kicker">READY WHEN YOU ARE</span>
                  <strong>
                    {selectedProduct
                      ? selectedProduct.name
                      : "Select a garment to continue"}
                  </strong>
                  <span>
                    {selectedMode === "personal"
                      ? uploadedPhotoUrl
                        ? "Your photo is uploaded and ready."
                        : "Upload a photo to prepare your preview."
                      : selectedVirtualModelDetails
                        ? `${selectedVirtualModelDetails.id} selected.`
                        : "Choose an AI model to prepare your preview."}
                  </span>
                </div>
                <Button
                  type="button"
                  className="try-on-generate-button"
                  onClick={handleGenerateTryOn}
                  disabled={!isReadyToGenerate || isGenerating}
                >
                  {isGenerating
                    ? "Generating your look…"
                    : generationError
                      ? "Try again"
                      : "Generate try-on"}
                </Button>
                <button
                  type="button"
                  className="tryon-reset-button"
                  onClick={handleResetTryOn}
                  disabled={isGenerating}
                >
                  Reset session
                </button>
                {generationError && (
                  <p className="try-on-validation-message" role="alert">
                    {generationError}
                  </p>
                )}
                {generationMessage && (
                  <p className="generation-success-message" role="status">
                    {generationMessage}
                  </p>
                )}
                {validationErrors.map((message) => (
                  <p key={message} className="try-on-validation-message">
                    {message}
                  </p>
                ))}
              </div>
            </section>
          </Reveal>

          <Reveal delay={0.2} duration={0.7} distance={18}>
            <aside className="tryon-workspace-panel tryon-garment-column">
              <TryOnGarmentLibrary
                products={catalogProducts}
                selectedProduct={selectedProduct}
                selectedColor={selectedColor}
                selectedSize={selectedSize}
                loading={
                  catalogLoading || (productLoading && Boolean(productId))
                }
                error={
                  catalogError ||
                  (productError && productId && !selectedProduct ? productError : "")
                }
                isGenerating={isGenerating}
                onSelectProduct={handleSelectProduct}
                onSelectColor={(color) => {
                  setSelectedColor(color);
                  setGenerationError("");
                  setGeneratedImageUrl(null);
                }}
                onSelectSize={(size) => {
                  setSelectedSize(size);
                  setGenerationError("");
                  setGeneratedImageUrl(null);
                }}
                onRetry={() => {
                  setCatalogReloadTick((tick) => tick + 1);
                  if (productId) setProductReloadTick((tick) => tick + 1);
                }}
              />
            </aside>
          </Reveal>
        </div>
      </Container>
    </main>
  );
}

export default function TryOnPage() {
  return (
    <Suspense
      fallback={
        <main className="try-on-page">
          <LoadingSpinner label="Loading Try-On workspace…" />
        </main>
      }
    >
      <TryOnContent />
    </Suspense>
  );
}
