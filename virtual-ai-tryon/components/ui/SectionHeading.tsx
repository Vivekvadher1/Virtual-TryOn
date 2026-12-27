import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "start" | "center";
  className?: string;
};

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "start",
  className,
}: SectionHeadingProps) {
  return (
    <header
      className={cn(
        "sb-section-heading",
        align === "center" && "sb-section-heading--center",
        className,
      )}
    >
      {eyebrow && <p className="sb-section-heading__eyebrow">{eyebrow}</p>}

      <h2 className="sb-section-heading__title">{title}</h2>

      {description && (
        <p className="sb-section-heading__description">{description}</p>
      )}
    </header>
  );
}
