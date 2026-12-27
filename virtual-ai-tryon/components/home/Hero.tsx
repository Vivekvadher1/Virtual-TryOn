"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowUpRight, MoveHorizontal } from "lucide-react";

import Container from "@/components/ui/Container";
import Reveal from "@/components/ui/Reveal";
import { buttonVariants } from "@/components/ui/button";
import { gsap, useGSAP } from "@/lib/gsap";

function SculptureArtwork({ transformed = false }: { transformed?: boolean }) {
  return (
    <svg
      className={`sb-sculpture-artwork ${
        transformed ? "is-transformed" : "is-original"
      }`}
      viewBox="0 0 720 520"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sculpture-sage" x1="170" y1="80" x2="530" y2="450">
          <stop offset="0%" stopColor="#DDE2D1" />
          <stop offset="50%" stopColor="#A6B19A" />
          <stop offset="100%" stopColor="#71816E" />
        </linearGradient>

        <linearGradient
          id="sculpture-burgundy"
          x1="210"
          y1="70"
          x2="530"
          y2="450"
        >
          <stop offset="0%" stopColor="#B17C83" />
          <stop offset="45%" stopColor="#793E4D" />
          <stop offset="100%" stopColor="#4E2636" />
        </linearGradient>

        <linearGradient
          id="sculpture-cream"
          x1="180"
          y1="100"
          x2="540"
          y2="420"
        >
          <stop offset="0%" stopColor="#F8F3E8" />
          <stop offset="100%" stopColor="#D8CEBC" />
        </linearGradient>

        <linearGradient
          id="sculpture-highlight"
          x1="200"
          y1="100"
          x2="510"
          y2="420"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
        </linearGradient>

        <radialGradient id="sculpture-glow">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>

        <filter
          id="sculpture-shadow"
          x="-30%"
          y="-30%"
          width="160%"
          height="170%"
        >
          <feGaussianBlur stdDeviation="15" />
        </filter>
      </defs>

      {/* Soft ambient glow */}
      <ellipse
        cx="360"
        cy="270"
        rx="225"
        ry="205"
        fill="url(#sculpture-glow)"
        opacity="0.55"
      />

      {/* Ground shadow */}
      <ellipse
        cx="360"
        cy="438"
        rx="150"
        ry="24"
        fill="#51483C"
        opacity="0.16"
        filter="url(#sculpture-shadow)"
      />

      {!transformed ? (
        <g className="sb-sculpture-form">
          {/* Floating geometric elements */}
          <path
            d="M167 164L190 126L213 164L190 202L167 164Z"
            fill="#A9B39D"
            opacity="0.75"
          />

          <path
            d="M522 128L540 98L558 128L540 158L522 128Z"
            fill="#C7BBA7"
            opacity="0.8"
          />

          <circle cx="534" cy="340" r="7" fill="#879780" />

          {/* Main crystalline sculpture */}
          <path
            d="M360 75L493 170L467 335L360 425L252 335L226 170L360 75Z"
            fill="url(#sculpture-sage)"
          />

          <path
            d="M360 75L493 170L360 222L226 170L360 75Z"
            fill="url(#sculpture-cream)"
          />

          <path d="M226 170L360 222L360 425L252 335L226 170Z" fill="#8D9B83" />

          <path d="M493 170L360 222L360 425L467 335L493 170Z" fill="#6F806D" />

          <path
            d="M360 75L360 222L493 170L360 75Z"
            fill="#DCE0D3"
            opacity="0.9"
          />

          <path
            d="M360 222L252 335L360 425L360 222Z"
            fill="#B6C0AA"
            opacity="0.7"
          />

          <path
            d="M360 222L467 335L360 425V222Z"
            fill="#7D8D78"
            opacity="0.9"
          />

          {/* Fine structural lines */}
          <path
            d="M360 75V425M226 170L467 335M493 170L252 335M226 170L493 170"
            stroke="#F8F5EA"
            strokeWidth="1.2"
            strokeOpacity="0.65"
          />

          <path
            d="M360 75L493 170L467 335L360 425L252 335L226 170L360 75Z"
            stroke="#667A68"
            strokeWidth="1.5"
            strokeOpacity="0.7"
          />

          {/* Orbit line */}
          <ellipse
            cx="360"
            cy="252"
            rx="205"
            ry="92"
            transform="rotate(-24 360 252)"
            stroke="#879780"
            strokeWidth="1"
            strokeDasharray="4 9"
            opacity="0.65"
          />
        </g>
      ) : (
        <g className="sb-sculpture-form">
          {/* Floating fragments */}
          <path
            d="M153 149L183 104L210 149L183 194L153 149Z"
            fill="#8D9B80"
            stroke="#65785F"
            strokeWidth="1"
          />

          <path d="M536 112L558 76L581 112L558 148L536 112Z" fill="#A87B78" />

          <path d="M557 359L574 332L592 359L574 386L557 359Z" fill="#879780" />

          <circle cx="182" cy="340" r="8" fill="#9B6871" />

          {/* Outer sculptural silhouette */}
          <path
            d="M359 54L473 119L546 228L500 351L360 448L219 350L174 226L246 119L359 54Z"
            fill="url(#sculpture-burgundy)"
          />

          {/* Upper folded facets */}
          <path d="M359 54L473 119L359 174L246 119L359 54Z" fill="#C28D8C" />

          <path
            d="M359 54L359 174L473 119L359 54Z"
            fill="#E0B5A9"
            opacity="0.8"
          />

          <path d="M246 119L359 174L294 251L174 226L246 119Z" fill="#9E6670" />

          <path d="M473 119L359 174L428 251L546 228L473 119Z" fill="#663344" />

          {/* Central dimensional folds */}
          <path
            d="M359 174L428 251L359 345L294 251L359 174Z"
            fill="url(#sculpture-cream)"
          />

          <path d="M359 174L359 345L428 251L359 174Z" fill="#B77B80" />

          <path d="M359 174L294 251L359 345V174Z" fill="#E4D6C5" />

          {/* Lower folded surfaces */}
          <path d="M174 226L294 251L359 345L219 350L174 226Z" fill="#879780" />

          <path d="M546 228L428 251L359 345L500 351L546 228Z" fill="#4F3540" />

          <path d="M219 350L359 345L360 448L219 350Z" fill="#A9B49B" />

          <path d="M500 351L359 345L360 448L500 351Z" fill="#713B4A" />

          <path
            d="M294 251L359 345L219 350L294 251Z"
            fill="#C7CDBA"
            opacity="0.9"
          />

          <path
            d="M428 251L359 345L500 351L428 251Z"
            fill="#9B6470"
            opacity="0.85"
          />

          {/* Fine architectural edges */}
          <g stroke="#F7EDE0" strokeWidth="1.15" strokeOpacity="0.62">
            <path d="M359 54V448" />
            <path d="M246 119L428 251" />
            <path d="M473 119L294 251" />
            <path d="M174 226L500 351" />
            <path d="M546 228L219 350" />
            <path d="M294 251L428 251" />
            <path d="M219 350L500 351" />
          </g>

          {/* Sculptural contour */}
          <path
            d="M359 54L473 119L546 228L500 351L360 448L219 350L174 226L246 119L359 54Z"
            stroke="#603443"
            strokeWidth="1.5"
          />

          {/* Orbit lines */}
          <ellipse
            cx="360"
            cy="251"
            rx="238"
            ry="112"
            transform="rotate(-27 360 251)"
            stroke="#8A5964"
            strokeWidth="1"
            strokeDasharray="3 8"
            opacity="0.75"
          />

          <ellipse
            cx="360"
            cy="251"
            rx="190"
            ry="80"
            transform="rotate(28 360 251)"
            stroke="#F4E9D9"
            strokeWidth="0.8"
            strokeDasharray="2 7"
            opacity="0.55"
          />

          {/* Highlight details */}
          <path
            d="M359 54L473 119L359 174"
            stroke="url(#sculpture-highlight)"
            strokeWidth="3"
            opacity="0.7"
          />
        </g>
      )}
    </svg>
  );
}

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const [comparison, setComparison] = useState(50);

  useGSAP(
    () => {
      const intro = gsap.timeline({
        defaults: {
          ease: "power3.out",
        },
      });

      intro.from(".sb-hero-stage", {
        opacity: 0,
        y: 35,
        scale: 0.975,
        duration: 1.1,
      });
    },
    { scope: heroRef },
  );

  return (
    <div className="sb-hero-wrap">
      <section className="sb-hero" ref={heroRef}>
        <Container size="wide">
          <div className="sb-hero-layout">
            {/* LEFT: HERO CONTENT */}
            <div className="sb-hero-copy">
              <Reveal distance={20}>
                <p className="sb-hero-eyebrow">
                  <span className="sb-hero-eyebrow-line" />A new perspective on
                  getting dressed
                </p>
              </Reveal>

              <Reveal delay={0.08} distance={25}>
                <h1>
                  Your style.
                  <br />
                  <span>Reimagined.</span>
                </h1>
              </Reveal>

              <Reveal delay={0.16} distance={20}>
                <p className="sb-hero-description">
                  Discover the freedom to experiment. Explore your next favorite
                  look and see fashion from a whole new perspective with
                  AI-powered virtual try-on.
                </p>
              </Reveal>

              <Reveal delay={0.24} distance={18}>
                <div className="sb-hero-actions">
                  <Link
                    href="/explore/try-on"
                    className={`${buttonVariants()} sb-hero-primary-button`}
                  >
                    Start your try-on
                    <span className="sb-button-icon">
                      <ArrowUpRight size={17} strokeWidth={1.7} />
                    </span>
                  </Link>

                  <Link href="/explore" className="sb-hero-secondary-link">
                    Explore collection
                    <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </Reveal>

              <Reveal delay={0.32} distance={15}>
                <div className="sb-hero-note">
                  <span className="sb-hero-note-mark" />
                  <span>Find the look. Feel the confidence.</span>
                </div>
              </Reveal>
            </div>

            {/* RIGHT: INTERACTIVE GEOMETRIC SCULPTURE */}
            <Reveal delay={0.12} duration={1.05} distance={25}>
              <div className="sb-hero-visual">
                <div className="sb-hero-stage">
                  <div className="sb-hero-stage-top">
                    <span>THE ART OF TRANSFORMATION</span>

                    <span className="sb-stage-status">
                      <span />
                      INTERACTIVE FORM
                    </span>
                  </div>

                  <div className="sb-comparison">
                    {/* Original geometric structure */}
                    <div className="sb-comparison-art sb-comparison-before">
                      <SculptureArtwork />
                    </div>

                    {/* Transformed geometric structure */}
                    <div
                      className="sb-comparison-art sb-comparison-after"
                      style={{
                        clipPath: `inset(0 0 0 ${comparison}%)`,
                      }}
                    >
                      <SculptureArtwork transformed />
                    </div>

                    {/* Background decorative details */}
                    <span className="sb-artwork-coordinate sb-coordinate-top">
                      FORM — 001
                    </span>

                    <span className="sb-artwork-coordinate sb-coordinate-bottom">
                      SAGE / BURGUNDY
                    </span>

                    {/* Comparison labels */}
                    <span className="sb-comparison-label sb-label-before">
                      ORIGINAL FORM
                    </span>

                    <span className="sb-comparison-label sb-label-after">
                      TRANSFORMED
                    </span>

                    {/* Draggable divider */}
                    <div
                      className="sb-comparison-divider"
                      style={{ left: `${comparison}%` }}
                    >
                      <span className="sb-comparison-handle">
                        <MoveHorizontal size={19} strokeWidth={1.6} />
                      </span>
                    </div>

                    <input
                      className="sb-comparison-range"
                      type="range"
                      min="0"
                      max="100"
                      value={comparison}
                      onChange={(event) =>
                        setComparison(Number(event.target.value))
                      }
                      aria-label="Drag to transform the geometric sculpture"
                      aria-valuetext={`${comparison}% transformed`}
                    />
                  </div>

                  {/* Stage footer */}
                  <div className="sb-hero-stage-footer">
                    <div>
                      <span className="sb-stage-caption">DESIGN EVOLUTION</span>

                      <strong>One form. A new perspective.</strong>
                    </div>

                    <span className="sb-stage-caption">DRAG TO TRANSFORM</span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>
    </div>
  );
}
