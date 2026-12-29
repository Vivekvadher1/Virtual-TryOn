"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FiCheck, FiShare2 } from "react-icons/fi";
import { getAuthHeaders, getAuthToken } from "@/utils/auth";
import BackButton from "@/components/ui/BackButton";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

interface SavedTryOnItem {
  _id: string;
  product?: string | null;
  productName: string;
  color?: string;
  size?: string;
  resultImageUrl: string;
  isShared?: boolean;
  shareToken?: string | null;
  createdAt: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

function formatSavedDate(isoDate: string): string {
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

export default function SavedTryOnsPage() {
  const [items, setItems] = useState<SavedTryOnItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUnauthenticated, setIsUnauthenticated] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadSavedTryOns() {
      if (!getAuthToken()) {
        setIsUnauthenticated(true);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMsg("");

        const res = await fetch(`${API_BASE}/api/tryon-history`, {
          method: "GET",
          headers: getAuthHeaders(),
        });

        if (res.status === 401) {
          setIsUnauthenticated(true);
          return;
        }

        const payload = await res.json();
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
    }

    loadSavedTryOns();
  }, []);

  async function handleCopyShareLink(id: string) {
    setSharingId(id);
    setErrorMsg("");

    try {
      const res = await fetch(`${API_BASE}/api/tryon-history/${encodeURIComponent(id)}/share`, {
        method: "POST",
        headers: getAuthHeaders(),
      });
      const payload = await res.json();
      if (!res.ok || !payload.success || !payload.data?.shareToken) {
        throw new Error(payload.message || "Unable to create a share link.");
      }

      setItems((prev) => prev.map((item) => item._id === id
        ? { ...item, isShared: true, shareToken: payload.data.shareToken }
        : item));

      const shareUrl = `${window.location.origin}/look?token=${encodeURIComponent(payload.data.shareToken)}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedId(id);
        setTimeout(() => {
          setCopiedId((prev) => (prev === id ? null : prev));
        }, 2000);
      } catch {
        window.prompt("Copy this shareable look link:", shareUrl);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to create a share link.");
    } finally {
      setSharingId(null);
    }
  }

  async function handleRevokeShareLink(id: string) {
    setSharingId(id);
    setErrorMsg("");

    try {
      const res = await fetch(`${API_BASE}/api/tryon-history/${encodeURIComponent(id)}/share`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      const payload = await res.json();
      if (!res.ok || !payload.success) {
        throw new Error(payload.message || "Unable to revoke the share link.");
      }
      setItems((prev) => prev.map((item) => item._id === id
        ? { ...item, isShared: false, shareToken: null }
        : item));
      setCopiedId((prev) => (prev === id ? null : prev));
      setErrorMsg("Share link revoked.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to revoke the share link.");
    } finally {
      setSharingId(null);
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

      setItems((prev) => prev.filter((item) => item._id !== id));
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
      <main className="tryons-page">
        <section className="tryons-state-card">
          <LoadingSpinner label="Loading your saved try-ons..." />
        </section>
      </main>
    );
  }

  if (isUnauthenticated) {
    return (
      <main className="tryons-page">
        <section className="tryons-state-card">
          <h1>Sign In to View Saved Try-Ons</h1>
          <p>Save and revisit your favorite AI virtual try-on looks anytime.</p>
          <Link href="/login" className="tryons-primary-btn">
            Login / Sign Up
          </Link>
        </section>
      </main>
    );
  }

  if (errorMsg && items.length === 0) {
    return (
      <main className="tryons-page">
        <section className="tryons-state-card">
          <h1>Unable to Load Try-Ons</h1>
          <p>{errorMsg}</p>
          <Link href="/explore/try-on" className="tryons-primary-btn">
            Go to Virtual Try-On
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="tryons-page">
      <div className="tryons-header">
        <div>
          <BackButton href="/explore/try-on" label="Back to Virtual Try-On" />
          <h1>My Saved Try-Ons</h1>
        </div>
        <span className="tryons-count-pill">
          {items.length} {items.length === 1 ? "Look" : "Looks"}
        </span>
      </div>

      {errorMsg && (
        <div role="alert" className="tryons-error-banner">
          {errorMsg}
        </div>
      )}

      {items.length === 0 ? (
        <section className="tryons-state-card">
          <h2>No Saved Try-Ons Yet</h2>
          <p>
            Generate a virtual try-on outfit and click Save Look to keep it in
            your gallery.
          </p>
          <Link href="/explore/try-on" className="tryons-primary-btn">
            Try On Outfits
          </Link>
        </section>
      ) : (
        <section className="tryons-grid">
          {items.map((item) => {
            const lookHref = item.shareToken
              ? `/look?token=${encodeURIComponent(item.shareToken)}`
              : "";
            const productHref = item.product
              ? `/explore/${item.product}${
                  item.color ? `?color=${encodeURIComponent(item.color)}` : ""
                }`
              : "/explore";
            const isCopied = copiedId === item._id;

            return (
              <article key={item._id} className="tryon-card">
                <div className="tryon-card-image-wrap">
                  <Image
                    src={item.resultImageUrl}
                    alt={item.productName}
                    width={360}
                    height={460}
                    loading="eager"
                    unoptimized
                    className="tryon-card-image"
                  />
                </div>

                <div className="tryon-card-body">
                  <h2 className="tryon-card-title">{item.productName}</h2>

                  <div className="tryon-card-meta">
                    {item.color && <span>Color: {item.color}</span>}
                    {item.size && <span>Size: {item.size}</span>}
                    <span>{formatSavedDate(item.createdAt)}</span>
                  </div>

                  <div className="tryon-card-actions">
                    <div className="tryon-actions-primary-row">
                      {item.isShared && lookHref && (
                        <Link href={lookHref} className="tryon-open-look-btn">
                          Open Look
                        </Link>
                      )}
                      <Link href={productHref} className="tryon-view-btn">
                        Product
                      </Link>
                    </div>

                    <div className="tryon-actions-secondary-row">
                      <button
                        type="button"
                        onClick={() => handleDeleteTryOn(item._id)}
                        disabled={deletingId === item._id}
                        className="tryon-delete-btn"
                      >
                        {deletingId === item._id ? "Removing..." : "Delete"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyShareLink(item._id)}
                        disabled={sharingId === item._id}
                        className={`tryon-share-btn ${isCopied ? "is-copied" : ""}`}
                        aria-label={
                          isCopied
                            ? `Copied link for ${item.productName}`
                            : `Copy share link for ${item.productName}`
                        }
                      >
                        {isCopied ? (
                          <FiCheck aria-hidden="true" />
                        ) : (
                          <FiShare2 aria-hidden="true" />
                        )}
                      </button>
                      {item.isShared && (
                        <button
                          type="button"
                          onClick={() => handleRevokeShareLink(item._id)}
                          disabled={sharingId === item._id}
                          className="tryon-delete-btn"
                          aria-label={`Revoke share link for ${item.productName}`}
                        >
                          Revoke Link
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}