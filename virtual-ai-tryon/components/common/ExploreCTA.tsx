// import Link from "next/link";
// import { IoIosArrowForward } from "react-icons/io";

// type ExploreCTAVariant = "home" | "about";

// interface ExploreCTAProps {
//   variant?: ExploreCTAVariant;
// }

// const CTA_CONTENT = {
//   home: {
//     label: "THE NEXT CHAPTER OF STYLE",
//     title: "Find Your",
//     highlight: "Signature Look.",
//     description:
//       "Discover pieces that reflect your personality. Explore new styles and experience a more personal way to shop with virtual try-on.",
//     button: "Explore Collection",
//     visualTitle: "STYLE",
//     visualSubtitle: "WITHOUT LIMITS",
//     visualTop: "DISCOVER",
//     visualBottom: "YOUR NEXT LOOK",
//     visualNumber: "01 / 05",
//   },
//   about: {
//     label: "YOUR STYLE JOURNEY STARTS HERE",
//     title: "Fashion Meets",
//     highlight: "Your Imagination.",
//     description:
//       "We believe finding your style should feel effortless. Explore a world of clothing, discover new favorites, and see how every look feels before you choose.",
//     button: "Discover Your Style",
//     visualTitle: "YOUR",
//     visualSubtitle: "STYLE STORY",
//     visualTop: "EXPLORE",
//     visualBottom: "EXPRESS YOURSELF",
//     visualNumber: "02 / 05",
//   },
// } satisfies Record<
//   ExploreCTAVariant,
//   {
//     label: string;
//     title: string;
//     highlight: string;
//     description: string;
//     button: string;
//     visualTitle: string;
//     visualSubtitle: string;
//     visualTop: string;
//     visualBottom: string;
//     visualNumber: string;
//   }
// >;

// export default function ExploreCTA({ variant = "home" }: ExploreCTAProps) {
//   const content = CTA_CONTENT[variant];

//   return (
//     <section
//       className={`explore-cta-section explore-cta-${variant}`}
//       aria-labelledby={`explore-cta-title-${variant}`}
//     >
//       <div className="explore-cta-content">
//         <div className="explore-cta-copy">
//           <span className="explore-cta-label">
//             <span className="explore-cta-label-dot" />
//             {content.label}
//           </span>

//           <h2 id={`explore-cta-title-${variant}`}>
//             {content.title}
//             <span>{content.highlight}</span>
//           </h2>

//           <p>{content.description}</p>

//           <Link href="/explore" className="explore-cta-button">
//             <span>{content.button}</span>
//             <span className="explore-cta-button-icon" aria-hidden="true">
//               <IoIosArrowForward />
//             </span>
//           </Link>
//         </div>

//         <div className="explore-cta-visual" aria-hidden="true">
//           <div className="explore-cta-orbit explore-cta-orbit-outer" />
//           <div className="explore-cta-orbit explore-cta-orbit-middle" />
//           <div className="explore-cta-orbit explore-cta-orbit-inner" />

//           <div className="explore-cta-visual-center">
//             <span className="explore-cta-visual-star">✳</span>
//             <span className="explore-cta-visual-title">
//               {content.visualTitle}
//             </span>
//             <span className="explore-cta-visual-subtitle">
//               {content.visualSubtitle}
//             </span>
//           </div>

//           <span className="explore-cta-visual-note explore-cta-note-top">
//             {content.visualTop}
//           </span>

//           <span className="explore-cta-visual-note explore-cta-note-bottom">
//             {content.visualBottom}
//           </span>

//           <span className="explore-cta-visual-number">
//             {content.visualNumber}
//           </span>
//         </div>

//         <span className="explore-cta-decoration" aria-hidden="true">
//           ✳
//         </span>
//       </div>
//     </section>
//   );
// }

import Image from "next/image";
import Link from "next/link";
import { IoIosArrowForward } from "react-icons/io";

type ExploreCTAVariant = "home" | "about";

interface ExploreCTAProps {
  variant?: ExploreCTAVariant;
}

const CTA_CONTENT = {
  home: {
    label: "THE NEXT CHAPTER OF STYLE",
    title: "Find Your",
    highlight: "Signature Look.",
    description:
      "Discover pieces that reflect your personality. Explore new styles and experience a more personal way to shop with virtual try-on.",
    button: "Explore Collection",
  },
  about: {
    label: "YOUR STYLE JOURNEY STARTS HERE",
    title: "Fashion Meets",
    highlight: "Your Imagination.",
    description:
      "We believe finding your style should feel effortless. Discover new clothing, explore fresh looks and express yourself with confidence.",
    button: "Discover Your Style",
  },
} satisfies Record<
  ExploreCTAVariant,
  {
    label: string;
    title: string;
    highlight: string;
    description: string;
    button: string;
  }
>;

export default function ExploreCTA({ variant = "home" }: ExploreCTAProps) {
  const content = CTA_CONTENT[variant];

  return (
    <section
      className={`explore-cta-section explore-cta-${variant}`}
      aria-labelledby={`explore-cta-heading-${variant}`}
    >
      <div className="explore-cta-content">
        <div className="explore-cta-copy">
          <span className="explore-cta-label">
            <span className="explore-cta-label-dot" />
            {content.label}
          </span>

          <h2 id={`explore-cta-heading-${variant}`}>
            {content.title}
            <span>{content.highlight}</span>
          </h2>

          <p>{content.description}</p>

          <Link href="/explore" className="explore-cta-button">
            <span>{content.button}</span>
            <span className="explore-cta-button-icon" aria-hidden="true">
              <IoIosArrowForward />
            </span>
          </Link>
        </div>

        {variant === "home" ? (
          <div className="explore-cta-art" aria-hidden="true">
            <div className="explore-cta-art-frame">
              <span className="explore-cta-art-index">01 / 05</span>

              <span className="explore-cta-art-outline">STYLE</span>

              <div className="explore-cta-art-word">
                <span className="explore-cta-art-word-small">YOUR</span>
                <span className="explore-cta-art-word-large">STYLE</span>
                <span className="explore-cta-art-word-caption">
                  MADE PERSONAL
                </span>
              </div>

              <span className="explore-cta-art-line" />
              <span className="explore-cta-art-mark">✳</span>
            </div>

            <span className="explore-cta-art-side-note">
              EXPLORE YOUR EXPRESSION
            </span>
          </div>
        ) : (
          <div className="explore-cta-fashion-visual">
            <div className="explore-cta-fashion-frame">
              <Image
                src="/images/Explore-Ribbion.jpg"
                alt="Fashion editorial showcasing an elegant outfit"
                fill
                sizes="(max-width: 640px) 100vw, 50vw"
                className="explore-cta-fashion-image"
              />
            </div>
            <span className="explore-cta-fashion-accent" aria-hidden="true" />
            <span className="explore-cta-fashion-spark" aria-hidden="true">
              ✳
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
