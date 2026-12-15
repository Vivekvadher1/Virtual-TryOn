import type { Metadata } from "next";
import { Bodoni_Moda, Manrope } from "next/font/google";

import "./globals.css";

import { cn } from "@/lib/utils";
import Footer from "@/components/common/Footer";
import Navbar from "@/components/layout/Navbar";
import { CartProvider } from "@/context/CartContext";
import ScrollToTopButton from "@/components/ui/ScrollToTopButton";

/* =========================================
   MIDNIGHT VELVET TYPOGRAPHY
   ========================================= */

// Editorial display font for headings.
const bodoniModa = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-bodoni-moda",
  display: "swap",
});

// Clean UI and body font.
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-manrope",
  display: "swap",
});

/* =========================================
   APPLICATION METADATA
   ========================================= */

export const metadata: Metadata = {
  title: "Virtual Try-On | Your Private Fitting Room",
  description:
    "Experience your personal virtual fitting room. Explore clothing and visualize outfits with AI-powered virtual try-on.",
};

/* =========================================
   ROOT LAYOUT
   Existing providers and shared components
   are intentionally preserved.
   ========================================= */

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        bodoniModa.variable,
        manrope.variable,
        "font-sans",
      )}
    >
      <body className="flex min-h-full flex-col font-sans">
        <CartProvider>
          <Navbar />

          <div className="flex-1">{children}</div>

          <ScrollToTopButton />

          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
