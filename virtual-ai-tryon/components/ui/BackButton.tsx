import Link from "next/link";
import { ChevronLeft } from "lucide-react";

interface BackButtonProps {
  href?: string;
  onClick?: () => void;
  label?: string;
  className?: string;
}

export default function BackButton({
  href,
  onClick,
  label = "Back",
  className = "",
}: BackButtonProps) {
  const classes = `ui-back-btn ${className}`.trim();

  const content = (
    <>
      <ChevronLeft className="ui-back-btn__icon" aria-hidden="true" />
      <span>{label}</span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes} aria-label={label}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={classes}
      aria-label={label}
    >
      {content}
    </button>
  );
}
