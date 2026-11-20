"use client";

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { GridLines } from "@/components/GridLines";
import styles from "./about.module.css";

export function ApproachPanel({ children }: { children: ReactNode }) {
  const transition = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: transition, offset: ["start start", "end end"] });
  const clipPath = useTransform(scrollYProgress, p => {
    // Same leading edge and timing as the homepage. Use viewport units because
    // this panel continues below the viewport after the pinned reveal finishes.
    const edge = 101 - p * 102;
    const curve = 36 * Math.sin(Math.PI * p);
    const points = Array.from({ length: 33 }, (_, i) => {
      const x = i / 32;
      return `${x * 100}% ${edge - curve * 4 * x * (1 - x)}svh`;
    });
    return `polygon(${points.join(",")},100% 100%,0% 100%)`;
  });
  return <section id="approach" className={styles.approachTransition} aria-labelledby="approach-title">
    <div ref={transition} className={styles.wipeTrack} aria-hidden="true" />
    <motion.div data-nav="dark" className={styles.approachBlue} style={{ clipPath: reduce ? "none" : clipPath }}>
      <GridLines />
      <div className={styles.approach}>{children}</div>
    </motion.div>
    <div className={styles.wipeRunway} aria-hidden="true" />
  </section>;
}
