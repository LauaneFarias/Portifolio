"use client";

import Lenis from "lenis";
import { gsap } from "@/lib/gsap";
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
    const advance = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(advance);
    return () => {
      gsap.ticker.remove(advance);
      lenis.destroy();
      instance = null;
    };
  }, []);
  return null;
}
