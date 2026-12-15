"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  MoveHorizontal,
  Sparkles,
} from "lucide-react";

import { gsap, useGSAP } from "@/lib/gsap";

const modelPresets = [
  {
    id: "studio",
    name: "Studio",
    label: "Model 01",
    image: "/images/Hero.png",
    position: "center",
  },
  {
    id: "editorial",
    name: "Editorial",
    label: "Model 02",
    image: "/images/about-fashion.png",
    position: "center",
  },
  {
    id: "modern",
    name: "Modern",
    label: "Model 03",
    image: "/images/Dress.jpg",
    position: "center",
  },
];

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);

  const [activeModel, setActiveModel] = useState(modelPresets[0]);
  const [comparison, setComparison] = useState(52);

  useGSAP(
    () => {
      const motion = gsap.matchMedia();

      motion.add("(prefers-reduced-motion: no-preference)", () => {
        const timeline = gsap.timeline({
          defaults: {
            ease: "power3.out",
          },
        });

        timeline
          .fromTo(
            ".hero-copy > *",
            {
              y: 24,
              opacity: 0,
            },
            {
              y: 0,
              opacity: 1,
              duration: 0.8,
              stagger: 0.12,
              clearProps: "all",
            },
          )
          .fromTo(
            ".hero-visual",
            {
              y: 24,
              opacity: 0,
              scale: 0.97,
            },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 0.9,
              clearProps: "all",
            },
            "-=0.5",
          )
          .fromTo(
            ".hero-model-picker",
            {
              y: 16,
              opacity: 0,
            },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              clearProps: "all",
            },
            "-=0.4",
          );
      });

      return () => motion.revert();
    },
    { scope: heroRef },
  );

  const handleComparisonChange = (value: string) => {
    setComparison(Number(value));
  };

  const comparisonStyle = {
    clipPath: `inset(0 ${100 - comparison}% 0 0)`,
  } as CSSProperties;

  return (
    <section className="hero" ref={heroRef}>
      <div className="hero-inner">
        {/* Left: Editorial content */}
        <div className="hero-copy">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow__icon">
              <Sparkles size={13} />
            </span>
            <span>THE FUTURE OF PERSONAL FASHION</span>
          </div>

          <h1 className="hero-title">
            Fashion,
            <br />
            <span>without</span>
            <br />
            <span className="hero-title__accent">the guesswork.</span>
          </h1>

          <p className="hero-description">
            Discover how your next outfit looks before you buy it. Experience a
            personal fitting room powered by AI, designed around your style.
          </p>

          <div className="hero-actions">
            <Link href="/explore/try-on" className="hero-primary-button">
              <span>Start Your Try-On</span>
              <span className="hero-button-icon">
                <ArrowUpRight size={17} />
              </span>
            </Link>

            <Link href="/explore" className="hero-secondary-button">
              Explore Collection
            </Link>
          </div>

          <div className="hero-bottom-note">
            <span className="hero-bottom-note__line" />
            <span>YOUR STYLE. YOUR FIT. YOUR CONFIDENCE.</span>
          </div>
        </div>

        {/* Right: Interactive comparison visual */}
        <div className="hero-visual">
          <div className="hero-visual__shell">
            <div className="hero-visual__frame">
              <div className="hero-visual__topbar">
                <div className="hero-visual__brand">
                  <span className="hero-visual__brand-dot" />
                  <span>VIRTUAL FITTING ROOM</span>
                </div>

                <span className="hero-visual__status">
                  <span />
                  LIVE PREVIEW
                </span>
              </div>

              <div className="hero-comparison">
                {/* After image */}
                <div className="hero-comparison__image">
                  <Image
                    src={activeModel.image}
                    alt={`${activeModel.name} fashion preview`}
                    fill
                    priority
                    sizes="(max-width: 768px) 100vw, 55vw"
                    style={{
                      objectFit: "cover",
                      objectPosition: activeModel.position,
                    }}
                  />
                </div>

                {/* Before image */}
                <div
                  className="hero-comparison__before"
                  style={comparisonStyle}
                >
                  <Image
                    src="/images/about-fashion.png"
                    alt="Original fashion reference"
                    fill
                    priority
                    sizes="(max-width: 768px) 100vw, 55vw"
                    style={{
                      objectFit: "cover",
                      objectPosition: "center",
                    }}
                  />
                </div>

                {/* Image labels */}
                <span className="hero-comparison__label hero-comparison__label--before">
                  ORIGINAL
                </span>

                <span className="hero-comparison__label hero-comparison__label--after">
                  AI PREVIEW
                </span>

                {/* Champagne comparison divider */}
                <div
                  className="hero-comparison__divider"
                  style={{ left: `${comparison}%` }}
                  aria-hidden="true"
                >
                  <span className="hero-comparison__handle">
                    <MoveHorizontal size={17} />
                  </span>
                </div>

                {/* Accessible draggable comparison control */}
                <input
                  className="hero-comparison__range"
                  type="range"
                  min="0"
                  max="100"
                  value={comparison}
                  onChange={(event) =>
                    handleComparisonChange(event.target.value)
                  }
                  aria-label="Adjust original and AI preview comparison"
                  aria-valuetext={`${comparison}% AI preview visible`}
                />

                <div className="hero-comparison__hint">
                  <MoveHorizontal size={13} />
                  <span>DRAG TO COMPARE</span>
                </div>
              </div>

              {/* Model presets */}
              <div className="hero-model-picker">
                <div className="hero-model-picker__heading">
                  <div>
                    <span className="hero-model-picker__title">
                      Choose your preview
                    </span>
                    <span className="hero-model-picker__subtitle">
                      Explore different fashion references
                    </span>
                  </div>

                  <span className="hero-model-picker__count">
                    0{modelPresets.length}
                  </span>
                </div>

                <div className="hero-model-picker__options">
                  {modelPresets.map((model) => (
                    <button
                      key={model.id}
                      type="button"
                      className={`hero-model-option ${
                        activeModel.id === model.id ? "is-active" : ""
                      }`}
                      onClick={() => {
                        setActiveModel(model);
                        setComparison(52);
                      }}
                      aria-pressed={activeModel.id === model.id}
                      aria-label={`Select ${model.label} fashion reference`}
                    >
                      <span className="hero-model-option__image">
                        <Image
                          src={model.image}
                          alt=""
                          fill
                          sizes="48px"
                          style={{
                            objectFit: "cover",
                            objectPosition: model.position,
                          }}
                        />
                      </span>

                      <span className="hero-model-option__label">
                        {model.label}
                      </span>

                      <span className="hero-model-option__indicator" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Floating preview information */}
          <div className="hero-floating-note">
            <span className="hero-floating-note__icon">
              <Sparkles size={15} />
            </span>

            <span>
              <strong>Made for your style</strong>
              <small>Explore your next look</small>
            </span>
          </div>

          <div className="hero-scroll-indicator">
            <span>SCROLL TO DISCOVER</span>
            <ArrowDown size={14} />
          </div>
        </div>
      </div>
    </section>
  );
}
