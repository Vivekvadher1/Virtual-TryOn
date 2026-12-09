"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FiCheck,
  FiExternalLink,
  FiShare2,
} from "react-icons/fi";
import { ChevronLeft } from "lucide-react";
import { IoSparklesSharp } from "react-icons/io5";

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

export default function SharedLookPage() {
  return (
    <Suspense
      fallback={
        <main className="shared-look-state-page">
          <div className="shared-look-state-card">
            <p>Loading shared look...</p>
          </div>
        </main>
      }
    >
      <SharedLookContent />
    </Suspense>
  );
}

function SharedLookContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id")?.trim() || "";
  const [look, setLook] = useState<SharedLookData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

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
        setLoading(true);
        setNotFound(false);

        const res = await fetch(
          `${API_BASE}/api/tryon-history/share/${encodeURIComponent(id)}`
        );
        if (res.status === 404) {
          if (active) setNotFound(true);
          return;
        }
        if (!res.ok) {
          throw new Error("Failed to load shared look.");
        }

        const json: { success: boolean; data: SharedLookData } =
          await res.json();
        if (active && json.success && json.data) {
          setLook(json.data);
        } else if (active) {
          setNotFound(true);
        }
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSharedLook();
    return () => {
      active = false;
    };
  }, [id]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this look link:", window.location.href);
    }
  };

  if (loading) {
    return (
      <main className="shared-look-state-page">
        <div className="shared-look-state-card">
          <div className="shared-look-spinner" aria-hidden="true" />
          <p>Loading shared look...</p>
        </div>
      </main>
    );
  }

  if (notFound || !look) {
    return (
      <main className="shared-look-state-page">
        <div className="shared-look-state-card">
          <h1>Look Not Found</h1>
          <p>This shared try-on link may have been removed or is invalid.</p>
          <Link href="/explore" className="shared-look-primary-btn">
            Explore Products
          </Link>
        </div>
      </main>
    );
  }

  const productHref = look.product
    ? `/explore/${look.product}${
        look.color ? `?color=${encodeURIComponent(look.color)}` : ""
      }`
    : "/explore";

  const tryOnHref = look.product
    ? `/explore/try-on?productId=${look.product}&color=${encodeURIComponent(
        look.color || ""
      )}&size=${encodeURIComponent(look.size || "")}`
    : "/explore/try-on";

  const createdLabel = formatLookDate(look.createdAt);

  return (
    <main className="shared-look-page">
      <div className="shared-look-ambient" aria-hidden="true" />

      <div className="shared-look-shell">
        <div className="shared-look-topbar">
          <Link href="/explore" className="shared-look-back-link">
            <ChevronLeft className="shared-look-back-icon" aria-hidden="true" />
            <span>Back to Explore</span>
          </Link>

          {createdLabel && (
            <span className="shared-look-date">Styled on {createdLabel}</span>
          )}
        </div>

        <section className="shared-look-card">
          <div className="shared-look-media">
            <img
              src={look.resultImageUrl}
              alt={`${look.productName} virtual try-on`}
              className="shared-look-image"
            />

            <span className="shared-look-studio-tag">
              <IoSparklesSharp aria-hidden="true" /> AI Studio Output
            </span>

            {look.garmentImageUrl && (
              <div className="shared-look-garment-pip" title="Garment used">
                <img
                  src={look.garmentImageUrl}
                  alt={`${look.productName} garment`}
                />
                <span>Garment</span>
              </div>
            )}
          </div>

          <div className="shared-look-details">
            <div className="shared-look-eyebrow">
              <span className="shared-look-dot" aria-hidden="true" />
              <span>Shared Try-On Look</span>
            </div>

            <h1 className="shared-look-title">{look.productName}</h1>

            {(look.color || look.size) && (
              <div className="shared-look-specs">
                {look.color && (
                  <div className="shared-look-spec-pill">
                    <span className="shared-look-spec-label">Color</span>
                    <strong>{look.color}</strong>
                  </div>
                )}
                {look.size && (
                  <div className="shared-look-spec-pill">
                    <span className="shared-look-spec-label">Size</span>
                    <strong>{look.size}</strong>
                  </div>
                )}
              </div>
            )}

            <div className="shared-look-divider" />

            <p className="shared-look-note">
              Generated AI try-on preview. Open the product page to inspect
              details or launch the try-on studio with this item.
            </p>

            <div className="shared-look-actions">
              <button
                type="button"
                className={`shared-look-copy-btn ${copied ? "is-copied" : ""}`}
                onClick={handleCopyLink}
              >
                {copied ? (
                  <>
                    <FiCheck className="shared-look-btn-icon" aria-hidden="true" />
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
                <FiExternalLink
                  className="shared-look-btn-icon"
                  aria-hidden="true"
                />
                <span>View Item</span>
              </Link>

              <Link href={tryOnHref} className="shared-look-primary-btn">
                <IoSparklesSharp 
                  className="shared-look-btn-icon"
                  aria-hidden="true"
                />
                <span>Try This Look</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}