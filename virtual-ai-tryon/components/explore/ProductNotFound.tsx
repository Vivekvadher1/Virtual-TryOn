"use client";

import { useRef } from "react";
import Link from "next/link";
import { MdOutlineDoubleArrow } from "react-icons/md";
import { RiGeminiFill } from "react-icons/ri";
import { gsap, useGSAP } from "@/lib/gsap";

interface ProductNotFoundProps {
  variant?: "product" | "page";
}

export default function ProductNotFound({
  variant = "product",
}: ProductNotFoundProps) {
  const pageRef = useRef<HTMLElement>(null);
  const isPageNotFound = variant === "page";

  const description = isPageNotFound
    ? "The page you're looking for doesn't exist, may have moved, or is no longer available."
    : "This piece may have gone out of style! The product you're looking for may have been removed, or the link might be incorrect.";

  useGSAP(
    () => {
      const root = pageRef.current;
      if (!root) return;

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (reduceMotion) return;

      const card = root.querySelector(".product-not-found-container");
      const dotA = root.querySelector(".not-found-orbit-dot--a");
      const dotB = root.querySelector(".not-found-orbit-dot--b");
      const pathA = root.querySelector<SVGPathElement>("#not-found-ellipse-a");
      const pathB = root.querySelector<SVGPathElement>("#not-found-ellipse-b");
      const sparkle = root.querySelector(".not-found-icon");

      if (card) {
        gsap.fromTo(
          card,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            ease: "power3.out",
            clearProps: "transform",
          },
        );
      }

      if (dotA && pathA && gsap.plugins.motionPath) {
        gsap.to(dotA, {
          motionPath: {
            path: pathA,
            align: pathA,
            alignOrigin: [0.5, 0.5],
          },
          duration: 14,
          repeat: -1,
          ease: "none",
        });
      }

      if (dotB && pathB && gsap.plugins.motionPath) {
        gsap.to(dotB, {
          motionPath: {
            path: pathB,
            align: pathB,
            alignOrigin: [0.5, 0.5],
            start: 0.5,
          },
          duration: 19,
          repeat: -1,
          ease: "none",
        });
      }

      if (sparkle) {
        gsap.to(sparkle, {
          y: -8,
          rotation: 8,
          duration: 1.15,
          repeat: -1,
          yoyo: true,
          ease: "power1.inOut",
        });
      }
    },
    { scope: pageRef, revertOnUpdate: true },
  );

  return (
    <main className="product-not-found-page" ref={pageRef}>
      <div className="product-not-found-container">
        <div className="not-found-visual" aria-label="Error 404">
          <svg
            className="not-found-orbits-svg"
            viewBox="0 0 640 240"
            fill="none"
            aria-hidden="true"
          >
            <path
              id="not-found-ellipse-a"
              d="M 90 120 C 90 54, 550 54, 550 120 C 550 186, 90 186, 90 120 Z"
              transform="rotate(-9 320 120)"
              className="not-found-ellipse not-found-ellipse--a"
            />
            <path
              id="not-found-ellipse-b"
              d="M 190 120 C 190 12, 450 12, 450 120 C 450 228, 190 228, 190 120 Z"
              transform="rotate(-14 320 120)"
              className="not-found-ellipse not-found-ellipse--b"
            />
          </svg>

          <span className="not-found-orbit-dot not-found-orbit-dot--a" aria-hidden="true" />
          <span className="not-found-orbit-dot not-found-orbit-dot--b" aria-hidden="true" />

          <span className="not-found-number" aria-hidden="true">
            404
          </span>

          <div className="not-found-icon" aria-hidden="true">
            <RiGeminiFill />
          </div>
        </div>

        <span className="not-found-label">
          {isPageNotFound ? "PAGE NOT FOUND" : "OOPS! WRONG TURN"}
        </span>

        <h1>{isPageNotFound ? "Lost Your Way?" : "Product Not Found"}</h1>

        <p>{description}</p>

        <div className="not-found-actions">
          <Link href="/explore" className="not-found-explore-btn">
            Explore Collection
            <span className="not-found-explore-badge" aria-hidden="true">
              <MdOutlineDoubleArrow />
            </span>
          </Link>

          <Link href="/" className="not-found-home-btn">
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}