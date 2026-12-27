"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { FiCheck, FiExternalLink, FiShare2 } from "react-icons/fi";
import { IoSparklesSharp } from "react-icons/io5";
import { gsap, useGSAP } from "@/lib/gsap";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import BackButton from "@/components/ui/BackButton";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

interface SharedLookData {
  _id: string;
  product?: string | null;
  productName: string;
  color?: string;
  size?: string;
  resultImageUrl: string;
  garmentImageUrl?: string;
  createdAt?: string;
}

function formatLookDate(isoDate?: string): string {
  if (!isoDate) return "";

  try {
    return new Date(isoDate).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function SharedLookFallback() {
  return (
    <main className="shared-look-state-page">
      <div className="shared-look-state-card">
        <LoadingSpinner label="Loading shared look..." />
      </div>
    </main>
  );
}

export default function SharedLookPage() {
  return (
    <Suspense fallback={<SharedLookFallback />}>
      <SharedLookContent />
    </Suspense>
  );
}

function SharedLookContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id")?.trim() || "";

  const rootRef = useRef<HTMLElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [look, setLook] = useState<SharedLookData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  // Load shared look data.
  useEffect(() => {
    let active = true;

    async function loadSharedLook() {
      if (!id) {
        if (active) {
          setNotFound(true);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(
          `${API_BASE}/api/tryon-history/share/${encodeURIComponent(id)}`,
        );

        if (res.status === 404) {
          if (active) {
            setNotFound(true);
            setLoading(false);
          }
          return;
        }

        if (!res.ok) {
          throw new Error("Failed to load shared look.");
        }

        const json: { success: boolean; data: SharedLookData } =
          await res.json();

        if (active && json.success && json.data) {
          setLook(json.data);
          setNotFound(false);
        } else if (active) {
          setNotFound(true);
        }
      } catch {
        if (active) {
          setNotFound(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSharedLook();

    return () => {
      active = false;
    };
  }, [id]);

  // Clear the copy-link timer when the component unmounts.
  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Restore GSAP-animated elements on any bfcache restore.
  useEffect(() => {
    const handlePageShow = () => {
      if (!rootRef.current) return;

      const animatedElements = rootRef.current.querySelectorAll(
        [
          ".shared-look-topbar",
          ".shared-look-media",
          ".shared-look-details > *",
          ".shared-look-state-card",
        ].join(","),
      );

      gsap.set(animatedElements, {
        opacity: 1,
        clearProps: "opacity,transform",
      });
    };

    window.addEventListener("pageshow", handlePageShow);

    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  // GSAP entrance animations (using fromTo so back-navigation never sticks at opacity: 0).
  useGSAP(
    () => {
      if (loading) return;

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (reduceMotion) return;

      if (notFound || !look) {
        gsap.fromTo(
          ".shared-look-state-card",
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            ease: "power3.out",
            clearProps: "opacity,transform",
          },
        );
        return;
      }

      const entrance = gsap.timeline({
        defaults: {
          ease: "power3.out",
        },
      });

      entrance
        .fromTo(
          ".shared-look-topbar",
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            clearProps: "opacity,transform",
          },
        )
        .fromTo(
          ".shared-look-media",
          { opacity: 0, y: 24, scale: 0.97 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.75,
            clearProps: "opacity,transform",
          },
          "-=0.2",
        )
        .fromTo(
          ".shared-look-details > *",
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            stagger: 0.08,
            clearProps: "opacity,transform",
          },
          "-=0.45",
        );
    },
    {
      scope: rootRef,
      dependencies: [loading, notFound, look],
    },
  );

  // Copy shared look URL.
  const handleCopyLink = async () => {
    const currentUrl = window.location.href;

    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);

      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }

      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      window.prompt("Copy this look link:", currentUrl);
    }
  };

  if (loading) {
    return <SharedLookFallback />;
  }

  if (notFound || !look) {
    return (
      <main ref={rootRef} className="shared-look-state-page">
        <div className="shared-look-state-card">
          <div className="shared-look-state-icon" aria-hidden="true">
            <IoSparklesSharp />
          </div>

          <span className="shared-look-state-eyebrow">
            Shared look unavailable
          </span>

          <h1>Look Not Found</h1>

          <p>
            This shared try-on link may have been removed or is no longer
            available. Explore the collection to discover another look.
          </p>

          <Link href="/explore" className="shared-look-primary-btn">
            <span>Explore Products</span>
            <span className="shared-look-btn-arrow" aria-hidden="true">
              <FiExternalLink />
            </span>
          </Link>
        </div>
      </main>
    );
  }

  const productHref = look.product
    ? `/explore/${encodeURIComponent(look.product)}${
        look.color ? `?color=${encodeURIComponent(look.color)}` : ""
      }`
    : "/explore";

  const tryOnHref = look.product
    ? `/explore/try-on?productId=${encodeURIComponent(
        look.product,
      )}&color=${encodeURIComponent(
        look.color || "",
      )}&size=${encodeURIComponent(look.size || "")}`
    : "/explore/try-on";

  const createdLabel = formatLookDate(look.createdAt);

  return (
    <main ref={rootRef} className="shared-look-page">
      <div className="shared-look-ambient" aria-hidden="true" />
      <div className="shared-look-grain" aria-hidden="true" />

      <div className="shared-look-shell">
        <div className="shared-look-topbar">
          <BackButton href="/explore" label="Back to Explore" />

          {createdLabel && (
            <div className="shared-look-date">
              <span className="shared-look-date-dot" aria-hidden="true" />
              <span>Created on {createdLabel}</span>
            </div>
          )}
        </div>

        <section className="shared-look-card">
          <div className="shared-look-visual-column">
            <div className="shared-look-media-shell">
              <div className="shared-look-media">
                <Image
                  src={look.resultImageUrl}
                  alt={`${look.productName} virtual try-on`}
                  width={1200}
                  height={1600}
                  unoptimized
                  priority
                  className="shared-look-image"
                />

                <div className="shared-look-image-overlay" aria-hidden="true" />

                <span className="shared-look-studio-tag">
                  <IoSparklesSharp aria-hidden="true" />
                  <span>AI Studio Output</span>
                </span>

                {look.garmentImageUrl && (
                  <div
                    className="shared-look-garment-pip"
                    title="Garment used for this try-on"
                  >
                    <div className="shared-look-garment-image-wrap">
                      <Image
                        src={look.garmentImageUrl}
                        alt={`${look.productName} garment`}
                        width={120}
                        height={150}
                        unoptimized
                      />
                    </div>
                    <span>Garment</span>
                  </div>
                )}
              </div>
            </div>

            <div className="shared-look-visual-caption">
              <span className="shared-look-caption-line" />
              <span>YOUR VIRTUAL FITTING</span>
              <span className="shared-look-caption-line" />
            </div>
          </div>

          <div className="shared-look-details">
            <div className="shared-look-eyebrow">
              <span className="shared-look-dot" aria-hidden="true" />
              <span>Shared Try-On Look</span>
            </div>

            <div className="shared-look-heading-group">
              <h1 className="shared-look-title">{look.productName}</h1>

              <p className="shared-look-subtitle">
                A personal style preview, brought to life with AI.
              </p>
            </div>

            {(look.color || look.size) && (
              <div className="shared-look-specs">
                {look.color && (
                  <div className="shared-look-spec">
                    <span className="shared-look-spec-label">Color</span>
                    <strong>{look.color}</strong>
                  </div>
                )}

                {look.size && (
                  <div className="shared-look-spec">
                    <span className="shared-look-spec-label">Size</span>
                    <strong>{look.size}</strong>
                  </div>
                )}
              </div>
            )}

            <div className="shared-look-divider" />

            <div className="shared-look-description">
              <span className="shared-look-description-mark" aria-hidden="true">
                “
              </span>

              <p>
                This is an AI-generated try-on preview. Explore the original
                item or bring it into the try-on studio to create your own look.
              </p>
            </div>

            <div className="shared-look-actions">
              <button
                type="button"
                className={`shared-look-copy-btn ${copied ? "is-copied" : ""}`}
                onClick={handleCopyLink}
                aria-live="polite"
              >
                {copied ? (
                  <>
                    <FiCheck
                      className="shared-look-btn-icon"
                      aria-hidden="true"
                    />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <FiShare2
                      className="shared-look-btn-icon"
                      aria-hidden="true"
                    />
                    <span>Copy Look Link</span>
                  </>
                )}
              </button>

              <Link href={productHref} className="shared-look-secondary-btn">
                <span>View Item</span>
                <FiExternalLink
                  className="shared-look-btn-icon"
                  aria-hidden="true"
                />
              </Link>

              <Link href={tryOnHref} className="shared-look-primary-btn">
                <span>Try This Look</span>
                <span className="shared-look-btn-arrow" aria-hidden="true">
                  <IoSparklesSharp />
                </span>
              </Link>
            </div>

            <div className="shared-look-footer-note">
              <IoSparklesSharp aria-hidden="true" />
              <span>Discover your style. Visualize your confidence.</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
