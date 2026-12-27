"use client";

import { LucideRotateCcw, LucideSlidersVertical } from "lucide-react";
import { RiCloudOffFill, RiSearchAi2Line } from "react-icons/ri";
import Link from "next/link";

type StatusVariant = "connection" | "empty";

interface ProductStatusCardProps {
  badge?: string;
  titlePrefix: string;
  titleHighlight: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
  variant?: StatusVariant;
  secondaryLabel?: string;
  secondaryHref?: string;
}

export default function ProductStatusCard({
  titlePrefix,
  titleHighlight,
  description,
  actionLabel,
  onAction,
  variant = "empty",
  secondaryLabel = "Back to Home",
  secondaryHref = "/",
}: ProductStatusCardProps) {
  const isConnection = variant === "connection";

  return (
    <section className="empty-state-card" aria-live="polite">
      <div className="empty-state-inner-frame" aria-hidden="true">
        <span className="empty-state-corner empty-state-corner--tl" />
        <span className="empty-state-corner empty-state-corner--tr" />
        <span className="empty-state-corner empty-state-corner--bl" />
        <span className="empty-state-corner empty-state-corner--br" />
      </div>

      <div className="empty-state-content">
        <div className="empty-state-visual" aria-hidden="true">
          <svg
            className="empty-state-arcs-svg"
            viewBox="0 0 260 220"
            fill="none"
          >
            {/* Inner ring: top & bottom */}
            <path
              d="M 76 79 A 62 62 0 0 1 184 79"
              pathLength={100}
              className="empty-state-arc empty-state-arc--inner empty-state-arc--top"
            />
            <path
              d="M 184 141 A 62 62 0 0 1 76 141"
              pathLength={100}
              className="empty-state-arc empty-state-arc--inner empty-state-arc--bottom"
            />

            {/* Outer ring: left & right */}
            <path
              d="M 178 41 A 84 84 0 0 1 178 179"
              pathLength={100}
              className="empty-state-arc empty-state-arc--outer empty-state-arc--right"
            />
            <path
              d="M 82 179 A 84 84 0 0 1 82 41"
              pathLength={100}
              className="empty-state-arc empty-state-arc--outer empty-state-arc--left"
            />
          </svg>

          <div className="empty-state-medallion">
            {isConnection ? <RiCloudOffFill /> : <RiSearchAi2Line />}
          </div>
        </div>

        <h3>
          {titlePrefix} <span>{titleHighlight}</span>
        </h3>

        <p>{description}</p>

        <div className="empty-state-actions">
          <button type="button" className="empty-state-btn" onClick={onAction}>
            <span>{actionLabel}</span>
            {isConnection ? (
              <LucideRotateCcw
                className="empty-state-btn__icon"
                aria-hidden="true"
              />
            ) : (
              <LucideSlidersVertical
                className="empty-state-btn__icon"
                aria-hidden="true"
              />
            )}
          </button>

          {secondaryLabel && secondaryHref && (
            <Link href={secondaryHref} className="empty-state-secondary-btn">
              {secondaryLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
