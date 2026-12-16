"use client";

import Link from "next/link";
import { FiTrash2 } from "react-icons/fi";
import type { TryOnHistoryItem } from "@/utils/TryOnHistory";
import Image from "next/image";

interface TryOnRecentHistoryProps {
  items: TryOnHistoryItem[];
  onSelectItem: (item: TryOnHistoryItem) => void;
  onClearHistory: () => void;
}

export default function TryOnRecentHistory({
  items,
  onSelectItem,
  onClearHistory,
}: TryOnRecentHistoryProps) {
  if (items.length === 0) return null;

  return (
    <section className="try-on-history-section">
      <div className="try-on-history-header">
        <h2>Recent Try-Ons</h2>
        <div className="photo-action-buttons">
          <Link href="/tryonhistory" className="upload-photo-btn">
            Saved Gallery
          </Link>
          <button
            type="button"
            className="clear-history-btn"
            onClick={onClearHistory}
          >
            <FiTrash2 aria-hidden="true" /> Clear History
          </button>
        </div>
      </div>

      <div className="try-on-history-grid">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="try-on-history-card"
            onClick={() => onSelectItem(item)}
          >
            <Image
              src={item.resultImageUrl}
              alt={`${item.productName} try-on`}
              width={180}
              height={220}
              unoptimized
              className="try-on-history-thumb"
            />
            <div className="try-on-history-meta">
              <strong>{item.productName}</strong>
              <span>
                {[item.color, item.size, item.sourceLabel]
                  .filter(Boolean)
                  .join(" • ")}
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
