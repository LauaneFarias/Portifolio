"use client";

import Lenis from "lenis";
import { cancelFrame, frame } from "framer-motion";
import { useEffect } from "react";

let instance: Lenis | null = null;

/** The running Lenis instance, so other components (e.g. the menu) can pause scrolling. */
export const getLenis = () => instance;

export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Nav.goTo owns anchor animation; enabling Lenis anchors runs it twice.
    const lenis = new Lenis({ autoRaf: false, anchors: false, smoothWheel: true, lerp: 0.1 });
    instance = lenis;
    // Advance scrolling before Motion measures its scroll-driven sections.
    const advance = ({ timestamp }: { timestamp: number }) => lenis.raf(timestamp);
    frame.read(advance, true);
    return () => {
      cancelFrame(advance);
      lenis.destroy();
      instance = null;
    };
  }, []);
  return null;
}
