import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  referrer: "no-referrer",
};

export default function SharedLookLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}
