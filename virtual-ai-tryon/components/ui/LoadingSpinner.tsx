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
        : "ui-spinner--md";

  return (
    <div
      className={`ui-spinner-wrapper ${className}`.trim()}
      role="status"
      aria-live="polite"
      aria-label={label || "Loading"}
    >
      <div className={`ui-spinner ${sizeClass}`} aria-hidden="true">
        <span className="ui-spinner__arc ui-spinner__arc--outer" />
        <span className="ui-spinner__arc ui-spinner__arc--inner" />
      </div>

      {label && <span className="ui-spinner-label">{label}</span>}
    </div>
  );
}
