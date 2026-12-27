"use client";

import Link from "next/link";
import Image from "next/image";
import { FiArrowUpRight, FiTrash2 } from "react-icons/fi";
import type { TryOnHistoryItem } from "@/utils/TryOnHistory";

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
  return (
    <section
      className="try-on-history-section"
      aria-label="Recent try-on history"
    >
      <div className="try-on-history-header">
        <div>
          <span className="tryon-panel-kicker">YOUR SESSIONS</span>
          <h2>Recent looks</h2>
        </div>
        <div className="tryon-history-actions">
          <Link href="/tryonhistory">
            Saved gallery <FiArrowUpRight aria-hidden="true" />
          </Link>
          {items.length > 0 && (
            <button
              type="button"
              className="clear-history-btn"
              onClick={onClearHistory}
            >
              <FiTrash2 aria-hidden="true" /> Clear
            </button>
          )}
        </div>
      </div>
      {items.length ? (
        <div className="try-on-history-grid">
          {items.slice(0, 4).map((item) => (
            <button
              key={item.id}
              type="button"
              className="try-on-history-card"
              onClick={() => onSelectItem(item)}
            >
              <Image
                src={item.resultImageUrl}
                alt={`${item.productName} try-on`}
                width={120}
                height={160}
                unoptimized
                className="try-on-history-thumb"
              />
              <span className="try-on-history-meta">
                <strong>{item.productName}</strong>
                <span>
                  {[item.color, item.size, item.sourceLabel]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="tryon-history-empty">
          Your generated looks will be saved here for quick access.
        </p>
      )}
    </section>
  );
}
