"use client";

/**
 * Centralized GSAP configuration for the Virtual Try-On application.
 *
 * Import GSAP utilities from this file inside client components.
 * This keeps plugin registration consistent across the application.
 */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

/* =========================================
   PLUGIN REGISTRATION
   ========================================= */

gsap.registerPlugin(ScrollTrigger, useGSAP);

/* =========================================
   SHARED EXPORTS
   ========================================= */

export { gsap, ScrollTrigger, useGSAP };
