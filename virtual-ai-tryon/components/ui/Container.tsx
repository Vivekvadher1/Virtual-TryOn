import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ContainerSize = "wide" | "content" | "narrow";

type ContainerProps = HTMLAttributes<HTMLDivElement> & {
  size?: ContainerSize;
};

export default function Container({
  size = "content",
  className,
  children,
  ...props
}: ContainerProps) {
  return (
    <div
      className={cn(
        "sb-container",
        `sb-container--${size}`,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}