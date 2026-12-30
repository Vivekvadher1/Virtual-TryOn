"use client";

import React from "react";
import { FiChevronLeft, FiChevronRight, FiPlus } from "react-icons/fi";
import { HiOutlineLightBulb } from "react-icons/hi";
import {
  ModelGender,
  VIRTUAL_MODELS,
  VirtualModel,
} from "@/src/constant/VirtualModel";
import Image from "next/image";

interface TryOnSourceSectionProps {
  selectedMode: "personal" | "virtual";
  uploadedImage: string | null;
  uploadedPhotoUrl: string | null;
  isUploadingPhoto: boolean;
  photoUploadError: string;
  lastUploadedFile: File | null;
  onImageFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRetryPhotoUpload: () => void;
  onClearUploadedPhoto: () => void;
  selectedModelGender: ModelGender;
  onChangeModelGender: (gender: ModelGender) => void;
  modelIndex: number;
  onChangeModelIndex: React.Dispatch<React.SetStateAction<number>>;
  selectedVirtualModel: string | null;
  onSelectVirtualModel: React.Dispatch<React.SetStateAction<string | null>>;
}

export default function TryOnSourceSection({
  selectedMode,
  uploadedImage,
  uploadedPhotoUrl,
  isUploadingPhoto,
  photoUploadError,
  lastUploadedFile,
  onImageFile,
  onRetryPhotoUpload,
  onClearUploadedPhoto,
  selectedModelGender,
  onChangeModelGender,
  modelIndex,
  onChangeModelIndex,
  selectedVirtualModel,
  onSelectVirtualModel,
}: TryOnSourceSectionProps) {
  if (selectedMode === "personal") {
    return (
      <div className="try-on-upload">
        <h2>Upload Your Photo</h2>
        <div className="upload-placeholder">
          <input
            type="file"
            id="photo-upload"
            accept="image/png, image/jpeg, image/webp"
            onChange={onImageFile}
            onClick={(e) => {
              e.currentTarget.value = "";
            }}
            hidden
          />
          {uploadedImage ? (
            <>
              <Image
                src={uploadedImage}
                alt="Uploaded preview"
                width={600}
                height={800}
                unoptimized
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
                <p className="try-on-validation-message">{photoUploadError}</p>
              )}
              <div className="photo-action-buttons">
                {!uploadedPhotoUrl && !isUploadingPhoto && lastUploadedFile && (
                  <button
                    type="button"
                    className="upload-photo-btn"
                    onClick={onRetryPhotoUpload}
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
                  onClick={onClearUploadedPhoto}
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
                <HiOutlineLightBulb aria-hidden="true" /> Use a clear, well-lit
                photo. Keep your full body visible for clothing try-on.
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  const currentModels = VIRTUAL_MODELS[selectedModelGender];
  const activeModel = currentModels[modelIndex] ?? currentModels[0];

  return (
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
                onChangeModelGender(g);
                onChangeModelIndex(0);
                onSelectVirtualModel(VIRTUAL_MODELS[g][0]?.id ?? null);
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
            onClick={() => {
              const nextIndex =
                (modelIndex - 1 + currentModels.length) % currentModels.length;
              onChangeModelIndex(nextIndex);
              onSelectVirtualModel(currentModels[nextIndex]?.id ?? null);
            }}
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
              onSelectVirtualModel((prev) =>
                prev === activeModel.id ? null : activeModel.id,
              )
            }
          >
            <div className="virtual-model-image-wrap">
              <Image
                src={activeModel.image}
                alt={activeModel.id}
                width={400}
                height={533}
                unoptimized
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
            onClick={() => {
              const nextIndex = (modelIndex + 1) % currentModels.length;
              onChangeModelIndex(nextIndex);
              onSelectVirtualModel(currentModels[nextIndex]?.id ?? null);
            }}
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
              className={idx === modelIndex ? "model-dot active" : "model-dot"}
              onClick={() => {
                onChangeModelIndex(idx);
                onSelectVirtualModel(model.id);
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
