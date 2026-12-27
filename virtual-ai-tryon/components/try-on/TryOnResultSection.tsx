"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { FiDownload, FiMaximize2 } from "react-icons/fi";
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
  const canvasRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<HTMLSpanElement>(null);
  const displayImage = generatedImageUrl || previewImageSrc;

  useEffect(() => {
    const beam = beamRef.current;
    const canvas = canvasRef.current;
    if (!beam || !canvas || !isGenerating) return;

    const context = gsap.context(() => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (reducedMotion) {
        gsap.set(beam, { autoAlpha: 0 });
        return;
      }
      gsap.fromTo(
        beam,
        { y: 0, autoAlpha: 0.25 },
        {
          y: Math.max(canvas.clientHeight - 2, 1),
          autoAlpha: 1,
          duration: 1.9,
          ease: "power2.inOut",
          repeat: -1,
          onRepeat: () => gsap.set(beam, { y: 0, autoAlpha: 0.25 }),
        },
      );
    }, canvas);

    return () => context.revert();
  }, [isGenerating]);

  return (
    <section className="try-on-result-section" aria-label="Live try-on preview">
      <div className="tryon-preview-heading">
        <div>
          <span className="tryon-panel-kicker">THE FITTING ROOM</span>
          <h2>Live preview</h2>
          <p>Your selected model and garment come together here.</p>
        </div>
        <div className={`try-on-status ${status.cls}`} role="status">
          <span className="status-dot" />
          {status.label}
        </div>
      </div>

      <div
        className={`tryon-preview-shell ${isGenerating ? "is-generating" : ""}`}
      >
        <div className="tryon-preview-canvas" ref={canvasRef}>
          {displayImage ? (
            <Image
              key={displayImage}
              src={displayImage}
              alt={
                generatedImageUrl
                  ? "Generated virtual try-on result"
                  : "Selected model preview"
              }
              width={900}
              height={1200}
              unoptimized
              priority
              className="tryon-preview-image"
            />
          ) : (
            <div className="tryon-preview-empty">
              <span>
                <HiOutlineSparkles aria-hidden="true" />
              </span>
              <strong>Your look starts here</strong>
              <p>
                Choose a model or upload a photo, then select a garment to
                prepare your preview.
              </p>
            </div>
          )}
          {isGenerating && (
            <>
              <span className="tryon-scan-beam" ref={beamRef} />
              <span className="tryon-scan-caption">Rendering your look</span>
            </>
          )}
          {generatedImageUrl && (
            <span className="tryon-result-stamp">AI RESULT</span>
          )}
        </div>
        <div className="tryon-preview-toolbar">
          <span>
            <FiMaximize2 aria-hidden="true" /> Studio canvas
          </span>
          <button
            type="button"
            onClick={onDownloadResult}
            disabled={!generatedImageUrl}
          >
            <FiDownload aria-hidden="true" /> Download result
          </button>
        </div>
      </div>
      <p className="tryon-preview-footnote">
        Preview images are generated from your selected photo or model and
        garment.
      </p>
    </section>
  );
}
