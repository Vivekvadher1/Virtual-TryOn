"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { FiChevronLeft, FiChevronRight, FiPlus } from "react-icons/fi";
import { HiOutlineLightBulb } from "react-icons/hi";
import {
  ModelGender,
  VIRTUAL_MODELS,
  VirtualModel,
} from "@/src/constant/VirtualModel";

interface TryOnSourceSectionProps {
  selectedMode: "personal" | "virtual";
  uploadedImage: string | null;
  uploadedPhotoUrl: string | null;
  isUploadingPhoto: boolean;
  photoUploadError: string;
  lastUploadedFile: File | null;
  onImageUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onImageFile: (file: File) => void;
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
  onImageUpload,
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
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (selectedMode === "personal") {
    return (
      <section className="try-on-upload" aria-label="Your model photo">
        <div className="tryon-source-heading">
          <span className="tryon-panel-kicker">YOUR MODEL</span>
          <h2>Upload your photo</h2>
          <p>Use a clear, full-length photo in natural light.</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          id="photo-upload"
          accept="image/png,image/jpeg,image/webp"
          onChange={onImageUpload}
          onClick={(event) => {
            event.currentTarget.value = "";
          }}
          hidden
        />
        <div
          className={`upload-placeholder ${isDragging ? "is-dragging" : ""} ${uploadedImage ? "has-photo" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setIsDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setIsDragging(false);
            const file = event.dataTransfer.files?.[0];
            if (file) onImageFile(file);
          }}
        >
          {uploadedImage ? (
            <>
              <div className="tryon-upload-preview-frame">
                <Image
                  src={uploadedImage}
                  alt="Uploaded model preview"
                  width={480}
                  height={640}
                  unoptimized
                  className="uploaded-photo-preview"
                />
              </div>
              <div className="tryon-upload-state-copy" role="status">
                <strong>
                  {isUploadingPhoto
                    ? "Uploading your photo"
                    : uploadedPhotoUrl
                      ? "Photo ready"
                      : "Photo preview loaded"}
                </strong>
                <span>
                  {isUploadingPhoto
                    ? "Securing your image for the try-on session…"
                    : uploadedPhotoUrl
                      ? "Your photo is ready to use."
                      : "Upload did not finish. Retry below."}
                </span>
              </div>
              {photoUploadError && (
                <p className="try-on-validation-message">{photoUploadError}</p>
              )}
              <div className="photo-action-buttons">
                {!uploadedPhotoUrl && !isUploadingPhoto && lastUploadedFile && (
                  <button
                    type="button"
                    className="tryon-text-button"
                    onClick={onRetryPhotoUpload}
                  >
                    Retry upload
                  </button>
                )}
                <button
                  type="button"
                  className="tryon-outline-button"
                  onClick={() => inputRef.current?.click()}
                >
                  Change photo
                </button>
                <button
                  type="button"
                  className="tryon-text-button"
                  onClick={onClearUploadedPhoto}
                >
                  Remove
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="upload-icon">
                <FiPlus aria-hidden="true" />
              </span>
              <h3>Drop your photo here</h3>
              <p>or browse files from your device</p>
              <button
                type="button"
                className="tryon-upload-button"
                onClick={() => inputRef.current?.click()}
              >
                Choose a photo
              </button>
              <span className="tryon-file-note">
                JPG, PNG or WEBP · up to 5 MB
              </span>
              <p className="upload-guidance-text">
                <HiOutlineLightBulb aria-hidden="true" /> Keep your full body
                visible, face forward, and arms slightly away from your torso.
              </p>
            </>
          )}
        </div>
      </section>
    );
  }

  const currentModels = VIRTUAL_MODELS[selectedModelGender];
  const activeModel = currentModels[modelIndex] ?? currentModels[0];

  return (
    <section className="virtual-model-section" aria-label="Choose an AI model">
      <div className="tryon-source-heading">
        <span className="tryon-panel-kicker">MODEL PRESETS</span>
        <h2>Choose your model</h2>
        <p>Select a studio model to preview the garment.</p>
      </div>
      <div className="virtual-model-panel">
        <div
          className="model-gender-options"
          role="group"
          aria-label="Model gender"
        >
          {(["male", "female"] as const).map((gender) => (
            <button
              key={gender}
              type="button"
              className={selectedModelGender === gender ? "active" : ""}
              aria-pressed={selectedModelGender === gender}
              onClick={() => {
                onChangeModelGender(gender);
                onChangeModelIndex(0);
              }}
            >
              {gender === "male" ? "Men" : "Women"}
            </button>
          ))}
        </div>
        <div className="virtual-model-carousel">
          <button
            type="button"
            className="model-nav-btn"
            aria-label="Previous model"
            onClick={() =>
              onChangeModelIndex(
                (index) =>
                  (index - 1 + currentModels.length) % currentModels.length,
              )
            }
          >
            <FiChevronLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`virtual-model-card ${selectedVirtualModel === activeModel.id ? "selected" : ""}`}
            onClick={() =>
              onSelectVirtualModel((previous) =>
                previous === activeModel.id ? null : activeModel.id,
              )
            }
            aria-pressed={selectedVirtualModel === activeModel.id}
          >
            <span className="virtual-model-image-wrap">
              <Image
                src={activeModel.image}
                alt={activeModel.id}
                width={400}
                height={533}
                unoptimized
                className="virtual-model-image"
              />
            </span>
            <span className="virtual-model-meta">
              <strong className="virtual-model-name">{activeModel.id}</strong>
              <span className="model-selected-label">
                {selectedVirtualModel === activeModel.id
                  ? "Selected"
                  : "Select model"}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="model-nav-btn"
            aria-label="Next model"
            onClick={() =>
              onChangeModelIndex((index) => (index + 1) % currentModels.length)
            }
          >
            <FiChevronRight aria-hidden="true" />
          </button>
        </div>
        <div className="model-carousel-dots" aria-label="Model selection">
          {currentModels.map((model: VirtualModel, index: number) => (
            <button
              key={model.id}
              type="button"
              aria-label={`Select ${model.id}`}
              aria-current={index === modelIndex ? "true" : undefined}
              className={
                index === modelIndex ? "model-dot active" : "model-dot"
              }
              onClick={() => {
                onChangeModelIndex(index);
                onSelectVirtualModel(model.id);
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
