"use client";

/**
 * Centralized GSAP configuration for the Virtual Try-On application.
 *
 * Import GSAP utilities from this file inside client components.
 * This keeps plugin registration consistent across the application.
 */

import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

/* =========================================
   PLUGIN REGISTRATION
   ========================================= */

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
}

/* =========================================
   SHARED EXPORTS
   ========================================= */

export { gsap, ScrollTrigger, MotionPathPlugin, useGSAP };
