"use client";

interface ProductStatusCardProps {
  badge: string;
  titlePrefix: string;
  titleHighlight: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}

export default function ProductStatusCard({
  badge,
  titlePrefix,
  titleHighlight,
  description,
  actionLabel,
  onAction,
}: ProductStatusCardProps) {
  return (
    <div className="empty-state-card">
      <span className="empty-state-badge">{badge}</span>
      <h3>
        {titlePrefix} <span>{titleHighlight}</span>
      </h3>
      <p>{description}</p>
      <button type="button" className="empty-state-btn" onClick={onAction}>
        {actionLabel}
      </button>
    </div>
  );
}