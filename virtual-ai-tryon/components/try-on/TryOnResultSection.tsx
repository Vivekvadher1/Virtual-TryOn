"use client";

import Image from "next/image";
import { FiCamera, FiDownload } from "react-icons/fi";
import { HiOutlineSparkles } from "react-icons/hi";

interface TryOnResultSectionProps {
  status: { label: string; cls: string };
  previewImageSrc: string | null;
  generatedImageUrl: string | null;
  isGenerating: boolean;
  onDownloadResult: () => void;
}

export default function TryOnResultSection({
  status,
  previewImageSrc,
  generatedImageUrl,
  isGenerating,
  onDownloadResult,
}: TryOnResultSectionProps) {
  return (
    <>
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
                <Image
                  src={previewImageSrc}
                  alt="Selected try-on source"
                  width={600}
                  height={800}
                  unoptimized
                />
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
                <Image
                  src={generatedImageUrl}
                  alt="AI-generated virtual try-on result"
                  width={600}
                  height={800}
                  unoptimized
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
          onClick={onDownloadResult}
        >
          <FiDownload aria-hidden="true" /> Download Try-On Result
        </button>
        <p>
          {generatedImageUrl
            ? "Your generated Try-On image is ready to download."
            : "Generate your virtual try-on first to download the result."}
        </p>
      </div>
    </>
  );
}
