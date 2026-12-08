"use client";

import { useEffect, useState } from "react";
import { RiArrowUpDoubleLine } from "react-icons/ri";

interface ScrollToTopButtonProps {
  threshold?: number;
}

export default function ScrollToTopButton({
  threshold = 320,
}: ScrollToTopButtonProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > threshold);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      className="scroll-to-top-btn"
      aria-label="Scroll back to top"
      title="Back to top"
    >
      <RiArrowUpDoubleLine size={18} aria-hidden="true" />
    </button>
  );
}
