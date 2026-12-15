"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { curvedReveal } from "@/lib/curvedReveal";
import styles from "./about.module.css";

export function ApproachPanel({ children }: { children: ReactNode }) {
  const transition = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  useGSAP(() => {
    if (!transition.current || !panel.current) return;
    if (reduce) { gsap.set(panel.current, { clearProps: "clip-path" }); return; }
    const progress = { value: 0 };
    gsap.set(panel.current, { clipPath: curvedReveal(0, "svh") });
    gsap.to(progress, { value: 1, ease: "none", scrollTrigger: { trigger: transition.current, start: "top top", end: "bottom bottom", scrub: true }, onUpdate: () => gsap.set(panel.current, { clipPath: curvedReveal(progress.value, "svh") }) });
  }, { scope: transition, dependencies: [reduce], revertOnUpdate: true });
  return <section id="approach" className={styles.approachTransition} aria-labelledby="approach-title">
    <div ref={transition} className={styles.wipeTrack} aria-hidden="true" />
    <div ref={panel} data-nav="dark" className={styles.approachBlue}>
      <div className={styles.approach}>{children}</div>
    </div>
    <div className={styles.wipeRunway} aria-hidden="true" />
  </section>;
}
