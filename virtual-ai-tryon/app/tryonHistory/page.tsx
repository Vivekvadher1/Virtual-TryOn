"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FiArrowUpRight,
  FiCheck,
  FiExternalLink,
  FiRefreshCw,
  FiShare2,
  FiTrash2,
} from "react-icons/fi";
import { gsap, useGSAP } from "@/lib/gsap";
import { getAuthHeaders, getAuthToken } from "@/utils/auth";
import BackButton from "@/components/ui/BackButton";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { IoSparklesSharp } from "react-icons/io5";

interface SavedTryOnItem {
  _id: string;
  product?: string | null;
  productName: string;
  color?: string;
  size?: string;
  resultImageUrl: string;
  createdAt: string;
}

interface SavedTryOnsResponse {
  success?: boolean;
  message?: string;
  data?: SavedTryOnItem[];
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

function formatSavedDate(isoDate: string): string {
  if (!isoDate) return "";

  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function SavedTryOnsPage() {
  const pageRef = useRef<HTMLElement>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [items, setItems] = useState<SavedTryOnItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUnauthenticated, setIsUnauthenticated] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadSavedTryOns = useCallback(async () => {
    if (!getAuthToken()) {
      setIsUnauthenticated(true);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setIsUnauthenticated(false);
      setErrorMsg("");

      const res = await fetch(`${API_BASE}/api/tryon-history`, {
        method: "GET",
        headers: getAuthHeaders(),
        cache: "no-store",
      });

      if (res.status === 401) {
        setIsUnauthenticated(true);
        return;
      }

      const payload: SavedTryOnsResponse = await res.json();

      if (!res.ok || !payload.success) {
        throw new Error(payload.message || "Unable to load saved try-ons.");
      }

      setItems(Array.isArray(payload.data) ? payload.data : []);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load saved try-ons.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoadTimer = window.setTimeout(() => {
      void loadSavedTryOns();
    }, 0);

    return () => {
      window.clearTimeout(initialLoadTimer);

      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = null;
      }
    };
  }, [loadSavedTryOns]);

  useGSAP(
    () => {
      if (loading || isUnauthenticated) return;

      gsap.fromTo(
        ".tryons-intro",
        { autoAlpha: 0, y: 22 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.75,
          ease: "power3.out",
        },
      );

      if (items.length > 0) {
        gsap.fromTo(
          ".tryon-card",
          { autoAlpha: 0, y: 28 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.075,
            ease: "power3.out",
            delay: 0.12,
          },
        );
      } else {
        gsap.fromTo(
          ".tryons-state-card",
          { autoAlpha: 0, y: 20 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.65,
            ease: "power3.out",
          },
        );
      }
    },
    {
      scope: pageRef,
      dependencies: [items.length, loading, isUnauthenticated],
    },
  );

  async function handleCopyShareLink(id: string) {
    const shareUrl = `${window.location.origin}/look?id=${encodeURIComponent(id)}`;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(id);

      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }

      copyTimeoutRef.current = setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2200);
    } catch {
      window.prompt("Copy this shareable look link:", shareUrl);
    }
  }

  async function handleDeleteTryOn(id: string) {
    setDeletingId(id);
    setErrorMsg("");

    try {
      const res = await fetch(`${API_BASE}/api/tryon-history/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (res.status === 401) {
        setIsUnauthenticated(true);
        return;
      }

      const payload = await res.json().catch(() => ({}));

      if (!res.ok || payload.success === false) {
        throw new Error(payload.message || "Failed to delete saved try-on.");
      }

      setItems((current) => current.filter((item) => item._id !== id));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to delete saved try-on.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return (
      <main className="tryons-page tryons-page--state" ref={pageRef}>
        <section className="tryons-state-card tryons-loading-card">
          <div className="tryons-state-icon" aria-hidden="true">
            <IoSparklesSharp />
          </div>
          <LoadingSpinner label="Loading your saved looks..." />
        </section>
      </main>
    );
  }

  if (isUnauthenticated) {
    return (
      <main className="tryons-page tryons-page--state" ref={pageRef}>
        <section className="tryons-state-card">
          <div className="tryons-state-icon" aria-hidden="true">
            <IoSparklesSharp />
          </div>
          <span className="tryons-eyebrow">Your personal gallery</span>
          <h1>Sign in to see your saved looks</h1>
          <p>
            Your virtual try-on creations are saved to your account. Sign in to
            revisit, share, and manage your looks.
          </p>
          <Link href="/login" className="tryons-primary-btn">
            Sign In / Create Account
            <FiArrowUpRight aria-hidden="true" />
          </Link>
          <Link href="/explore/try-on" className="tryons-text-link">
            Explore the try-on studio
          </Link>
        </section>
      </main>
    );
  }

  if (errorMsg && items.length === 0) {
    return (
      <main className="tryons-page tryons-page--state" ref={pageRef}>
        <section className="tryons-state-card">
          <div
            className="tryons-state-icon tryons-state-icon--error"
            aria-hidden="true"
          >
            <FiRefreshCw />
          </div>
          <span className="tryons-eyebrow">Gallery unavailable</span>
          <h1>We couldn&apos;t load your looks</h1>
          <p>{errorMsg}</p>
          <button
            type="button"
            className="tryons-primary-btn"
            onClick={() => void loadSavedTryOns()}
          >
            Try Again
            <FiRefreshCw aria-hidden="true" />
          </button>
          <Link href="/explore/try-on" className="tryons-text-link">
            Return to Virtual Try-On
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="tryons-page" ref={pageRef}>
      <div className="tryons-ambient" aria-hidden="true" />

      <section
        className="tryons-header tryons-intro"
        aria-label="Gallery header"
      >
        <div className="tryons-topbar">
          <BackButton href="/explore/try-on" label="Back to Studio" />
          <span className="tryons-topbar-tag">PERSONAL LOOKBOOK</span>
        </div>

        <div className="tryons-heading-row">
          <div className="tryons-heading-copy">
            <span className="tryons-eyebrow">
              <IoSparklesSharp aria-hidden="true" />
              Your virtual wardrobe
            </span>
            <h1>
              Looks worth
              <span> keeping.</span>
            </h1>
            <p>
              Every saved try-on, collected in one place. Revisit your
              favourites, share a look, or find the piece again.
            </p>
          </div>

          <div className="tryons-header-aside">
            <div className="tryons-count-card">
              <span className="tryons-count-number">{items.length}</span>
              <span className="tryons-count-label">
                {items.length === 1 ? "Saved look" : "Saved looks"}
              </span>
            </div>

            <Link href="/explore/try-on" className="tryons-create-link">
              <IoSparklesSharp aria-hidden="true" />
              <span>Create a look</span>
              <FiArrowUpRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {errorMsg && (
        <div role="alert" className="tryons-error-banner">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg("")}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      <section
        className="tryons-gallery-section"
        aria-label="Saved try-on looks"
      >
        <div className="tryons-gallery-heading">
          <div>
            <span className="tryons-section-kicker">The collection</span>
            <h2>Your saved gallery</h2>
          </div>
          {items.length > 0 && (
            <span className="tryons-gallery-total">
              {items.length.toString().padStart(2, "0")}{" "}
              {items.length === 1 ? "LOOK" : "LOOKS"}
            </span>
          )}
        </div>

        {items.length === 0 ? (
          <section className="tryons-state-card tryons-empty-card">
            <div className="tryons-state-icon" aria-hidden="true">
              <IoSparklesSharp />
            </div>
            <span className="tryons-eyebrow">A fresh start</span>
            <h2>Your gallery is waiting</h2>
            <p>
              Generate a virtual try-on and choose Save Look. Your creations
              will appear here, ready whenever you need them.
            </p>
            <Link href="/explore/try-on" className="tryons-primary-btn">
              Try on an outfit
              <FiArrowUpRight aria-hidden="true" />
            </Link>
          </section>
        ) : (
          <div className="tryons-grid">
            {items.map((item, index) => {
              const lookHref = `/look?id=${encodeURIComponent(item._id)}`;
              const productHref = item.product
                ? `/explore/${item.product}${
                    item.color ? `?color=${encodeURIComponent(item.color)}` : ""
                  }`
                : "/explore";

              const isCopied = copiedId === item._id;
              const isDeleting = deletingId === item._id;
              const savedDate = formatSavedDate(item.createdAt);

              return (
                <article className="tryon-card" key={item._id}>
                  <Link
                    href={lookHref}
                    className="tryon-card-media"
                    aria-label={`Open saved look: ${item.productName}`}
                  >
                    <Image
                      src={item.resultImageUrl}
                      alt={`${item.productName} virtual try-on`}
                      width={520}
                      height={680}
                      unoptimized
                      className="tryon-card-image"
                    />
                    <span className="tryon-card-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="tryon-card-open-indicator">
                      <FiArrowUpRight aria-hidden="true" />
                    </span>
                    <span className="tryon-card-image-caption">
                      <IoSparklesSharp aria-hidden="true" />
                      AI try-on result
                    </span>
                  </Link>

                  <div className="tryon-card-body">
                    <div className="tryon-card-topline">
                      <span className="tryon-card-category">Saved look</span>
                      {savedDate && (
                        <time dateTime={item.createdAt}>{savedDate}</time>
                      )}
                    </div>

                    <h3 className="tryon-card-title">{item.productName}</h3>

                    {(item.color || item.size) && (
                      <div className="tryon-card-meta">
                        {item.color && (
                          <span>
                            <i className="tryon-meta-dot" aria-hidden="true" />
                            {item.color}
                          </span>
                        )}
                        {item.size && <span>Size {item.size}</span>}
                      </div>
                    )}

                    <div className="tryon-card-divider" />

                    <div className="tryon-card-actions">
                      <div className="tryon-actions-primary-row">
                        <Link href={lookHref} className="tryon-open-look-btn">
                          Open look
                          <FiArrowUpRight aria-hidden="true" />
                        </Link>
                        <Link href={productHref} className="tryon-view-btn">
                          <FiExternalLink aria-hidden="true" />
                          Product
                        </Link>
                      </div>

                      <div className="tryon-actions-secondary-row">
                        <button
                          type="button"
                          onClick={() => void handleDeleteTryOn(item._id)}
                          disabled={isDeleting}
                          className="tryon-delete-btn"
                          aria-label={`Delete saved look: ${item.productName}`}
                        >
                          <FiTrash2 aria-hidden="true" />
                          {isDeleting ? "Removing..." : "Remove look"}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopyShareLink(item._id)}
                          className={`tryon-share-btn ${isCopied ? "is-copied" : ""}`}
                          aria-label={
                            isCopied
                              ? `Copied link for ${item.productName}`
                              : `Copy share link for ${item.productName}`
                          }
                          title={isCopied ? "Link copied" : "Copy share link"}
                        >
                          {isCopied ? (
                            <FiCheck aria-hidden="true" />
                          ) : (
                            <FiShare2 aria-hidden="true" />
                          )}
                          <span>{isCopied ? "Copied" : "Share"}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {items.length > 0 && (
        <footer className="tryons-gallery-footer">
          <span>
            <FiCheck aria-hidden="true" />
            Your saved looks are stored with your account.
          </span>
          <Link href="/explore/try-on">
            Back to the studio
            <FiArrowUpRight aria-hidden="true" />
          </Link>
        </footer>
      )}
    </main>
  );
}
