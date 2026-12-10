interface LoadingSpinnerProps {
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export default function LoadingSpinner({
  label,
  size = "md",
  className = "",
}: LoadingSpinnerProps) {
  const sizeClass =
    size === "sm"
      ? "ui-spinner--sm"
      : size === "lg"
        ? "ui-spinner--lg"
        : "";

  return (
    <div className={className} role="status" aria-live="polite">
      <div className={`ui-spinner ${sizeClass}`} aria-hidden="true" />
      {label && <span className="ui-spinner-label">{label}</span>}
    </div>
  );
}