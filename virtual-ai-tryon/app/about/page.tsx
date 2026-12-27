// "use client";

// import { useRef, useState } from "react";
// import Image from "next/image";
// import Link from "next/link";
// import { FiArrowDown, FiArrowRight, FiArrowUpRight } from "react-icons/fi";
// import { gsap, useGSAP } from "@/lib/gsap";
// import ExploreCTA from "@/components/common/ExploreCTA";

// const PRINCIPLES = [
//   {
//     title: "Confidence",
//     short: "Make every choice with greater clarity.",
//     description:
//       "Online shopping should feel less like a guess. We help you preview outfits before you decide, so you can explore new looks with more confidence.",
//     mark: "01",
//   },
//   {
//     title: "Innovation",
//     short: "Technology that makes fashion more intuitive.",
//     description:
//       "We bring AI-powered virtual try-on into the shopping experience, making it easier to experiment with clothing and discover possibilities.",
//     mark: "02",
//   },
//   {
//     title: "Personal style",
//     short: "Your identity, expressed through what you wear.",
//     description:
//       "Style is personal. Our experience is designed to help you explore different combinations and find the looks that feel most like you.",
//     mark: "03",
//   },
// ];

// const JOURNEY_STEPS = [
//   {
//     title: "Start with your photo",
//     description:
//       "Upload a clear photo of yourself or choose one of our AI models to begin.",
//     detail: "Your starting point",
//   },
//   {
//     title: "Find something you love",
//     description:
//       "Explore clothing across categories, choose a colour and select the look you want to preview.",
//     detail: "Your style discovery",
//   },
//   {
//     title: "Preview your look",
//     description:
//       "Generate a virtual try-on preview and explore how the selected outfit could look on you.",
//     detail: "Your new perspective",
//   },
// ];

// export default function AboutPage() {
//   const pageRef = useRef<HTMLElement>(null);
//   const [activePrinciple, setActivePrinciple] = useState(0);

//   useGSAP(
//     () => {
//       const page = pageRef.current;
//       if (!page) return;

//       const motion = gsap.matchMedia();

//       motion.add("(prefers-reduced-motion: no-preference)", () => {
//         const heroTimeline = gsap.timeline({
//           defaults: {
//             ease: "power3.out",
//           },
//         });

//         heroTimeline
//           .fromTo(
//             "[data-about-hero-copy]",
//             { y: 38, opacity: 0 },
//             { y: 0, opacity: 1, duration: 0.85, clearProps: "transform" },
//           )
//           .fromTo(
//             "[data-about-hero-image]",
//             { y: 32, opacity: 0, scale: 0.97 },
//             {
//               y: 0,
//               opacity: 1,
//               scale: 1,
//               duration: 1.0,
//               clearProps: "transform",
//             },
//             "-=0.5",
//           );
//       });

//       return () => motion.revert();
//     },
//     { scope: pageRef, revertOnUpdate: true },
//   );

//   const currentPrinciple = PRINCIPLES[activePrinciple];

//   const renderPrincipleFeature = (
//     principle: (typeof PRINCIPLES)[number],
//     index: number,
//     variantClass: string,
//     includeTabPanelProps: boolean,
//   ) => (
//     <div
//       className={`about-principle-feature ${variantClass}`}
//       {...(includeTabPanelProps
//         ? {
//             role: "tabpanel",
//             id: `about-principle-panel-${index}`,
//             "aria-labelledby": `about-principle-tab-${index}`,
//           }
//         : { "aria-hidden": true })}
//       key={`${variantClass}-${index}`}
//       data-index={index}
//     >
//       <span className="about-feature-rings" aria-hidden="true">
//         <span className="about-feature-ring-dot" />
//       </span>

//       <div className="about-principle-feature-top">
//         <span>Our point of view</span>
//         <span className="about-feature-mark">{principle.mark}</span>
//       </div>

//       <div className="about-principle-feature-content">
//         <span className="about-feature-symbol" aria-hidden="true">
//           {index === 0 ? "C" : index === 1 ? "I" : "S"}
//         </span>

//         <h3>{principle.title}</h3>
//         <p>{principle.description}</p>
//       </div>

//       <div className="about-feature-bottom">
//         <span>Built around you</span>
//         <span className="about-feature-line">
//           <span className="about-feature-line-dot" />
//         </span>
//       </div>
//     </div>
//   );

//   return (
//     <main ref={pageRef} className="about-page">
//       {/* HERO SECTION */}
//       <section className="about-hero">
//         <div className="about-hero-inner">
//           <div className="about-hero-content" data-about-hero-copy>
//             <div className="about-eyebrow-row">
//               <span className="about-eyebrow">
//                 A more personal way to explore fashion
//               </span>
//               <span className="about-eyebrow-line" aria-hidden="true" />
//             </div>

//             <h1>
//               Fashion feels different when you can
//               <span> see yourself in it.</span>
//             </h1>

//             <p>
//               We are bringing technology and personal style together to make
//               discovering your next favourite look feel more intuitive,
//               interactive, and confident.
//             </p>

//             <Link href="/explore" className="about-primary-link">
//               Explore the collection
//               <span className="about-link-icon">
//                 <FiArrowUpRight aria-hidden="true" />
//               </span>
//             </Link>

//             <div className="about-hero-note">
//               <span className="about-signoff-mark" aria-hidden="true">
//                 V
//               </span>
//               <span>
//                 <strong>Virtual Try-On</strong>
//                 <small>Discover a new perspective on your wardrobe</small>
//               </span>
//               <span className="about-note-line" aria-hidden="true" />
//             </div>
//           </div>

//           <div className="about-hero-media" data-about-hero-image>
//             <div className="about-hero-arch-outer">
//               <div className="about-hero-arch-frame">
//                 <Image
//                   src="/images/about-fashion.png"
//                   alt="Fashion inspiration and personal style"
//                   width={1200}
//                   height={900}
//                   priority
//                   sizes="(max-width: 900px) 100vw, 50vw"
//                 />
//               </div>
//             </div>

//             <div className="about-image-caption">
//               <span>Style is personal.</span>
//               <span>So should be the experience.</span>
//             </div>
//           </div>
//         </div>

//         <a className="about-scroll-cue" href="#our-story">
//           <span>Explore our story</span>
//           <FiArrowDown aria-hidden="true" />
//         </a>
//       </section>

//       {/* OUR STORY SECTION */}
//       <section id="our-story" className="about-story-section">
//         <div className="about-story-grid">
//           <div className="about-story-visual">
//             <div className="about-story-arch-outer">
//               <div className="about-story-image-shell">
//                 <Image
//                   src="/images/about-fashion-2.png"
//                   alt="A closer look at fashion, clothing, and individual style"
//                   width={1200}
//                   height={900}
//                   loading="lazy"
//                   sizes="(max-width: 900px) 100vw, 48vw"
//                 />
//               </div>
//             </div>

//             <div className="about-story-image-note">
//               <span className="about-note-dot" />
//               <span>Made around the way you explore</span>
//             </div>
//           </div>

//           <div className="about-story-copy">
//             <div className="about-eyebrow-row">
//               <span className="about-eyebrow">Why we started</span>
//               <span className="about-eyebrow-line" aria-hidden="true" />
//             </div>

//             <h2>
//               The best part of fashion is <span>finding</span>
//               <span> what feels like you.</span>
//             </h2>

//             <div className="about-story-paragraphs">
//               <p>
//                 Finding the right outfit online can sometimes feel uncertain.
//                 You see something you love, but imagining how it might look on
//                 you is not always easy.
//               </p>

//               <p>
//                 That is where our journey begins. We are building a smarter
//                 fashion experience that brings technology and personal style
//                 together through virtual try-on.
//               </p>

//               <p>
//                 Our goal is to make exploring fashion more interactive and
//                 convenient, helping you discover styles that feel right for you
//                 before you make your choice.
//               </p>
//             </div>

//             <div className="about-story-signoff">
//               <span className="about-signoff-mark" aria-hidden="true">
//                 V
//               </span>
//               <span>
//                 <strong>Virtual Try-On</strong>
//                 <small>See more possibilities. Find your style.</small>
//               </span>
//               <span className="about-signoff-line" aria-hidden="true" />
//             </div>
//           </div>
//         </div>
//       </section>

//       {/* PRINCIPLES SECTION */}
//       <section className="about-principles-section">
//         <div className="about-section-heading">
//           <div className="about-eyebrow-row about-eyebrow-row--centered">
//             <span className="about-eyebrow">What guides us</span>
//             <span className="about-eyebrow-line" aria-hidden="true" />
//           </div>

//           <h2>
//             A better way to experience
//             <span> what you wear.</span>
//           </h2>

//           <p>
//             Everything we build comes back to three simple ideas: helping you
//             feel confident, making technology useful, and keeping your style
//             yours.
//           </p>
//         </div>

//         <div className="about-principles-layout">
//           <div
//             className="about-principles-list"
//             role="tablist"
//             aria-label="Our principles"
//           >
//             {PRINCIPLES.map((principle, index) => {
//               const isActive = activePrinciple === index;

//               return (
//                 <div
//                   key={principle.title}
//                   className={`about-principle-item ${isActive ? "is-active" : ""}`}
//                 >
//                   <button
//                     type="button"
//                     role="tab"
//                     id={`about-principle-tab-${index}`}
//                     aria-selected={isActive}
//                     aria-controls={`about-principle-panel-${index}`}
//                     className={`about-principle-tab ${
//                       isActive ? "is-active" : ""
//                     }`}
//                     onMouseEnter={() => setActivePrinciple(index)}
//                     onClick={() => setActivePrinciple(index)}
//                   >
//                     <span className="about-principle-index">
//                       {principle.mark}
//                     </span>

//                     <span className="about-principle-tab-copy">
//                       <strong>{principle.title}</strong>
//                       <small>{principle.short}</small>
//                     </span>

//                     <span className="about-principle-arrow" aria-hidden="true">
//                       {isActive ? <FiArrowRight /> : <FiArrowUpRight />}
//                     </span>
//                   </button>

//                   {isActive &&
//                     renderPrincipleFeature(
//                       principle,
//                       index,
//                       "about-principle-feature--mobile",
//                       false,
//                     )}
//                 </div>
//               );
//             })}
//           </div>

//           {renderPrincipleFeature(
//             currentPrinciple,
//             activePrinciple,
//             "about-principle-feature--desktop",
//             true,
//           )}
//         </div>
//       </section>

//       {/* JOURNEY SECTION */}
//       <section className="about-journey-section">
//         <div className="about-journey-inner">
//           <div className="about-section-heading">
//             <div className="about-eyebrow-row about-eyebrow-row--centered">
//               <span className="about-eyebrow">A simpler experience</span>
//               <span className="about-eyebrow-line" aria-hidden="true" />
//             </div>

//             <h2>
//               From inspiration
//               <span> to your next look.</span>
//             </h2>

//             <p>
//               Getting started is simple. A few steps bring your outfit ideas
//               into a virtual try-on experience.
//             </p>
//           </div>

//           <div className="about-steps">
//             {JOURNEY_STEPS.map((step, index) => (
//               <article className="about-step" key={step.title}>
//                 <div className="about-step-top">
//                   <span className="about-step-index">
//                     {String(index + 1).padStart(2, "0")}
//                   </span>
//                   <span className="about-step-connector" />
//                 </div>

//                 <span className="about-step-detail">{step.detail}</span>
//                 <h3>{step.title}</h3>
//                 <p>{step.description}</p>

//                 <span className="about-step-bottom">
//                   <span>
//                     {index === 2 ? "Explore your result" : "Continue"}
//                   </span>
//                   <FiArrowUpRight aria-hidden="true" />
//                 </span>
//               </article>
//             ))}
//           </div>
//         </div>
//       </section>

//       {/* FINAL CTA */}
//       <ExploreCTA variant="about" />
//     </main>
//   );
// }
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FiArrowDown, FiArrowRight, FiArrowUpRight } from "react-icons/fi";
import { gsap, useGSAP } from "@/lib/gsap";
import ExploreCTA from "@/components/common/ExploreCTA";

const PRINCIPLES = [
  {
    title: "Confidence",
    short: "Make every choice with greater clarity.",
    description:
      "Online shopping should feel less like a guess. We help you preview outfits before you decide, so you can explore new looks with more confidence.",
    mark: "01",
  },
  {
    title: "Innovation",
    short: "Technology that makes fashion more intuitive.",
    description:
      "We bring AI-powered virtual try-on into the shopping experience, making it easier to experiment with clothing and discover possibilities.",
    mark: "02",
  },
  {
    title: "Personal style",
    short: "Your identity, expressed through what you wear.",
    description:
      "Style is personal. Our experience is designed to help you explore different combinations and find the looks that feel most like you.",
    mark: "03",
  },
];

const JOURNEY_STEPS = [
  {
    title: "Start with your photo",
    description:
      "Upload a clear photo of yourself or choose one of our AI models to begin.",
    detail: "Your starting point",
  },
  {
    title: "Find something you love",
    description:
      "Explore clothing across categories, choose a colour and select the look you want to preview.",
    detail: "Your style discovery",
  },
  {
    title: "Preview your look",
    description:
      "Generate a virtual try-on preview and explore how the selected outfit could look on you.",
    detail: "Your new perspective",
  },
];

export default function AboutPage() {
  const pageRef = useRef<HTMLElement>(null);
  const [activePrinciple, setActivePrinciple] = useState(0);
  const [hoveredPrinciple, setHoveredPrinciple] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 900px)");
    const syncViewport = () => setIsMobile(mediaQuery.matches);

    syncViewport();
    mediaQuery.addEventListener("change", syncViewport);
    return () => mediaQuery.removeEventListener("change", syncViewport);
  }, []);

  useGSAP(
    () => {
      const page = pageRef.current;
      if (!page) return;

      const motion = gsap.matchMedia();

      motion.add("(prefers-reduced-motion: no-preference)", () => {
        const heroTimeline = gsap.timeline({
          defaults: {
            ease: "power3.out",
          },
        });

        heroTimeline
          .fromTo(
            "[data-about-hero-copy]",
            { y: 38, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.85, clearProps: "transform" },
          )
          .fromTo(
            "[data-about-hero-image]",
            { y: 32, opacity: 0, scale: 0.97 },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 1.0,
              clearProps: "transform",
            },
            "-=0.5",
          );
      });

      return () => motion.revert();
    },
    { scope: pageRef, revertOnUpdate: true },
  );

  return (
    <main ref={pageRef} className="about-page">
      {/* HERO SECTION */}
      <section className="about-hero">
        <div className="about-hero-inner">
          <div className="about-hero-content" data-about-hero-copy>
            <div className="about-eyebrow-row">
              <span className="about-eyebrow">
                A more personal way to explore fashion
              </span>
              <span className="about-eyebrow-line" aria-hidden="true" />
            </div>

            <h1>
              Fashion feels different when you can
              <span> see yourself in it.</span>
            </h1>

            <p>
              We are bringing technology and personal style together to make
              discovering your next favourite look feel more intuitive,
              interactive, and confident.
            </p>

            <Link href="/explore" className="about-primary-link">
              Explore the collection
              <span className="about-link-icon">
                <FiArrowUpRight aria-hidden="true" />
              </span>
            </Link>

            <div className="about-hero-note">
              <span className="about-signoff-mark" aria-hidden="true">
                V
              </span>
              <span>
                <strong>Virtual Try-On</strong>
                <small>Discover a new perspective on your wardrobe</small>
              </span>
              <span className="about-note-line" aria-hidden="true" />
            </div>
          </div>

          <div className="about-hero-media" data-about-hero-image>
            <div className="about-hero-arch-outer">
              <div className="about-hero-arch-frame">
                <Image
                  src="/images/about-fashion.png"
                  alt="Fashion inspiration and personal style"
                  width={1200}
                  height={900}
                  priority
                  sizes="(max-width: 900px) 100vw, 50vw"
                />
              </div>
            </div>

            <div className="about-image-caption">
              <span>Style is personal.</span>
              <span>So should be the experience.</span>
            </div>
          </div>
        </div>

        <a className="about-scroll-cue" href="#our-story">
          <span>Explore our story</span>
          <FiArrowDown aria-hidden="true" />
        </a>
      </section>

      {/* OUR STORY SECTION */}
      <section id="our-story" className="about-story-section">
        <div className="about-story-grid">
          <div className="about-story-visual">
            <div className="about-story-arch-outer">
              <div className="about-story-image-shell">
                <Image
                  src="/images/about-fashion-2.png"
                  alt="A closer look at fashion, clothing, and individual style"
                  width={1200}
                  height={900}
                  loading="lazy"
                  sizes="(max-width: 900px) 100vw, 48vw"
                />
              </div>
            </div>

            <div className="about-story-image-note">
              <span className="about-note-dot" />
              <span>Made around the way you explore</span>
            </div>
          </div>

          <div className="about-story-copy">
            <div className="about-eyebrow-row">
              <span className="about-eyebrow">Why we started</span>
              <span className="about-eyebrow-line" aria-hidden="true" />
            </div>

            <h2>
              The best part of fashion is <span>finding</span>
              <span> what feels like you.</span>
            </h2>

            <div className="about-story-paragraphs">
              <p>
                Finding the right outfit online can sometimes feel uncertain.
                You see something you love, but imagining how it might look on
                you is not always easy.
              </p>

              <p>
                That is where our journey begins. We are building a smarter
                fashion experience that brings technology and personal style
                together through virtual try-on.
              </p>

              <p>
                Our goal is to make exploring fashion more interactive and
                convenient, helping you discover styles that feel right for you
                before you make your choice.
              </p>
            </div>

            <div className="about-story-signoff">
              <span className="about-signoff-mark" aria-hidden="true">
                V
              </span>
              <span>
                <strong>Virtual Try-On</strong>
                <small>See more possibilities. Find your style.</small>
              </span>
              <span className="about-signoff-line" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* PRINCIPLES SECTION */}
      <section className="about-principles-section">
        <div className="about-section-heading">
          <div className="about-eyebrow-row about-eyebrow-row--centered">
            <span className="about-eyebrow">What guides us</span>
            <span className="about-eyebrow-line" aria-hidden="true" />
          </div>

          <h2>
            A better way to experience
            <span> what you wear.</span>
          </h2>

          <p>
            Everything we build comes back to three simple ideas: helping you
            feel confident, making technology useful, and keeping your style
            yours.
          </p>
        </div>

        <div className="about-principles-grid">
          {PRINCIPLES.map((principle, index) => {
            const isMobileOpen = isMobile && activePrinciple === index;
            const isDesktopHovered = !isMobile && hoveredPrinciple === index;
            const isExpanded = isMobile ? isMobileOpen : isDesktopHovered;

            return (
              <article
                key={principle.title}
                onMouseEnter={() => {
                  if (!isMobile) setHoveredPrinciple(index);
                }}
                onMouseLeave={() => {
                  if (!isMobile) setHoveredPrinciple(null);
                }}
                className={`about-principle-card ${
                  isMobileOpen ? "is-active" : ""
                } ${isDesktopHovered ? "is-hovered" : ""}`}
              >
                <button
                  type="button"
                  className="about-principle-card-trigger"
                  aria-expanded={isMobile ? isMobileOpen : undefined}
                  aria-controls={
                    isMobile
                      ? `about-principle-description-${index}`
                      : undefined
                  }
                  onFocus={() => {
                    if (!isMobile) setHoveredPrinciple(index);
                  }}
                  onBlur={() => {
                    if (!isMobile) setHoveredPrinciple(null);
                  }}
                  onClick={() => {
                    if (isMobile) {
                      setActivePrinciple((prev) =>
                        prev === index ? -1 : index,
                      );
                    }
                  }}
                >
                  <span className="about-principle-card-top">
                    <span className="about-principle-card-index">
                      {principle.mark}
                    </span>

                    <span className="about-principle-card-arrow">
                      {isExpanded ? <FiArrowRight /> : <FiArrowUpRight />}
                    </span>
                  </span>

                  <span className="about-principle-card-title">
                    {principle.title}
                  </span>

                  <span className="about-principle-card-short">
                    {principle.short}
                  </span>
                </button>

                <div
                  id={`about-principle-description-${index}`}
                  className={`about-principle-card-description ${isExpanded ? "is-open" : ""}`}
                  aria-hidden={!isExpanded}
                >
                  <div className="about-principle-card-description-inner">
                    <p>{principle.description}</p>
                    <span className="about-principle-card-footer">
                      <span>Built around you</span>
                      <span className="about-principle-card-footer-line" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* JOURNEY SECTION */}
      <section className="about-journey-section">
        <div className="about-journey-inner">
          <div className="about-section-heading">
            <div className="about-eyebrow-row about-eyebrow-row--centered">
              <span className="about-eyebrow">A simpler experience</span>
              <span className="about-eyebrow-line" aria-hidden="true" />
            </div>

            <h2>
              From inspiration
              <span> to your next look.</span>
            </h2>

            <p>
              Getting started is simple. A few steps bring your outfit ideas
              into a virtual try-on experience.
            </p>
          </div>

          <div className="about-steps">
            {JOURNEY_STEPS.map((step, index) => (
              <article className="about-step" key={step.title}>
                <div className="about-step-top">
                  <span className="about-step-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="about-step-connector" />
                </div>

                <span className="about-step-detail">{step.detail}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>

                <span className="about-step-bottom">
                  <span>
                    {index === 2 ? "Explore your result" : "Continue"}
                  </span>
                  <FiArrowUpRight aria-hidden="true" />
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <ExploreCTA variant="about" />
    </main>
  );
}
