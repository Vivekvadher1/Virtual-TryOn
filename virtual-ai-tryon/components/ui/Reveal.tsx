"use client";

import { useRef } from "react";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { gsap, useGSAP } from "@/lib/gsap";

type RevealProps = HTMLAttributes<HTMLDivElement> & {
  delay?: number;
  duration?: number;
  distance?: number;
};

export default function Reveal({
  children,
  className,
  delay = 0,
  duration = 0.8,
  distance = 24,
  ...props
}: RevealProps) {
  const elementRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const element = elementRef.current;

      if (!element) return;

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (prefersReducedMotion) {
        gsap.set(element, {
          clearProps: "all",
        });

        return;
      }

      gsap.fromTo(
        element,
        {
          autoAlpha: 0,
          y: distance,
        },
        {
          autoAlpha: 1,
          y: 0,
          duration,
          delay,
          ease: "power3.out",
          scrollTrigger: {
            trigger: element,
            start: "top 88%",
            once: true,
          },
        },
      );
    },
    {
      scope: elementRef,
      dependencies: [delay, duration, distance],
      revertOnUpdate: true,
    },
  );

  return (
    <div
      ref={elementRef}
      className={cn("sb-reveal", className)}
      {...props}
    >
      {children}
    </div>
  );
}