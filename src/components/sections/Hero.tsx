"use client";

import { GridLines } from "@/components/GridLines";

import { motion, useReducedMotion } from "framer-motion";
import styles from "./Hero.module.css";
import { useCallback } from "react";
import { useProjectTransition } from "@/components/ProjectTransition";
import { HeroSphere } from "@/components/HeroSphere";
import { useIntroDone } from "@/components/Intro";
import { goTo } from "@/components/Nav";
import { u } from "@/lib/utils";
import type { Work } from "@/lib/work";

const EASE = [0.22, 1, 0.36, 1] as const;

function HeroTitle() {
  return <div aria-hidden="true">
    <div className={styles.title}>MOTION<br />DESIGNER</div>
    <p className="mt-3 text-center font-display text-3xl font-light uppercase thunder-italic">Oddcelo</p>
  </div>;
}

export function Hero() {
  const ready = useIntroDone();
  const reduce = useReducedMotion();
  const transitionToProject = useProjectTransition();
  const play = useCallback((work: Work, element?: HTMLElement) => transitionToProject(work, element), [transitionToProject]);

  const show = (delay: number, y = 16) => ({
    initial: reduce ? false : { opacity: 0, y },
    animate: ready || reduce ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: 0.9, delay, ease: EASE },
  });

  return (
    <section id="top" data-nav="light" className="relative h-svh min-h-[560px] overflow-hidden bg-bone text-cobalt">
      <GridLines absolute />
      <h1 className="sr-only">Oddcelo, motion designer: great animations for stunning ideas</h1>

      {/* Original identity at the centre of the project cloud */}
      <motion.div {...show(0.1, 24)} className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2" style={{ width: "clamp(240px, 36.8vw, 530px)" }}>
        <HeroTitle />
      </motion.div>

      <HeroSphere onPlay={play} />

      <motion.p
        {...show(0.35)}
        className="pointer-events-none absolute z-[200] font-display uppercase"
        style={{ left: `max(16px, ${u(25)})`, bottom: `max(16px, ${u(10)})`, fontFamily: "var(--font-thunder), sans-serif", fontSize: "clamp(14px, 1.2vw, 18px)", lineHeight: 1.1 }}
      >
        <span className="thunder-italic block font-normal">Great animations</span>
        <span className="block font-semibold">for stunning ideas</span>
      </motion.p>

      <motion.a
        {...show(0.45)}
        href="#about"
        onClick={goTo("#about")}
        className="absolute z-[200] inline-flex min-h-11 flex-col items-center gap-2 text-center font-display font-semibold uppercase whitespace-nowrap tracking-[0.25em] focus-visible:outline-2 focus-visible:outline-offset-4"
        style={{ right: `max(16px, ${u(25)})`, bottom: `max(16px, ${u(10)})`, fontSize: `clamp(12px, 0.9vw, 13px)`, lineHeight: 1 }}
      >
        <span aria-hidden className="scroll-chevrons">
          <span /><span /><span />
        </span>
        Scroll down
      </motion.a>


    </section>
  );
}
