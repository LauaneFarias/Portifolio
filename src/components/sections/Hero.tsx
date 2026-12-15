"use client";

import { GridLines } from "@/components/GridLines";

import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import styles from "./Hero.module.css";
import { useEffect, useRef, useState } from "react";
import { useIntroDone } from "@/components/Intro";
import { HeroSphere } from "@/components/HeroSphere";
import { goTo } from "@/components/Nav";
import { u } from "@/lib/utils";

function HeroTitle() {
  return <div aria-hidden="true">
    <GlitchTitle />
  </div>;
}

export function Hero() {
  const ready = useIntroDone();
  const reduce = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const tagline = useRef<HTMLParagraphElement>(null);
  const scrollLink = useRef<HTMLAnchorElement>(null);
  useGSAP(() => {
    if (!ready && !reduce) return;
    const elements = [title.current, tagline.current, scrollLink.current].filter((el): el is HTMLElement => !!el);
    if (reduce) { gsap.set(elements, { clearProps: "all" }); return; }
    const timeline = gsap.timeline();
    if (title.current) timeline.fromTo(title.current, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: .9, ease: "power3.out", delay: .1 });
    timeline.fromTo(tagline.current, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .9, ease: "power3.out" }, "-=.65");
    timeline.fromTo(scrollLink.current, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .9, ease: "power3.out" }, "-=.7");
  }, { scope: title, dependencies: [ready, reduce], revertOnUpdate: true });

  useGSAP(() => {
    const el = section.current;
    if (!el || reduce) return;
    gsap.to(el, { opacity: 0, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
  }, { scope: section, dependencies: [reduce], revertOnUpdate: true });

  return (
    <section ref={section} id="top" data-nav="light" className="relative h-svh min-h-[560px] overflow-hidden noise-surface text-cobalt">
      <GridLines cols={5} rows={4} absolute />
      <h1 className="sr-only">Oddcelo, motion designer: great animations for stunning ideas</h1>

      <div ref={title} className="pointer-events-none absolute left-1/2 top-1/2 z-[50] -translate-x-1/2 -translate-y-1/2" style={{ width: "min(94vw, 1400px)" }}>
        <HeroTitle />
      </div>

      {(ready || reduce) && <HeroSphere />}

      <p ref={tagline}
        className="pointer-events-none absolute z-[200] font-display uppercase"
        style={{ left: `max(16px, ${u(25)})`, bottom: `max(16px, ${u(10)})`, fontSize: "clamp(14px, 1.2vw, 18px)", lineHeight: 1.1 }}
      >
        <TypedTagline lines={TAGLINE} start={ready} />
      </p>

      <a ref={scrollLink}
        href="#about"
        onClick={goTo("#about")}
        className="absolute z-[200] inline-flex min-h-11 flex-col items-center gap-2 text-center font-display font-semibold uppercase whitespace-nowrap tracking-[0.25em] focus-visible:outline-2 focus-visible:outline-offset-4"
        style={{ right: `max(16px, ${u(25)})`, bottom: `max(16px, ${u(10)})`, fontSize: `clamp(12px, 0.9vw, 13px)`, lineHeight: 1 }}
      >
        <span aria-hidden className="scroll-chevrons">
          <span /><span /><span />
        </span>
        Scroll down
      </a>


    </section>
  );
}

const WORDS = [["MOTION", "DESIGNER"], ["ODDCELO"]];

/** Hero title: glitches between "MOTION / DESIGNER" and "ODDCELO" every 3s. */
function GlitchTitle() {
  const [index, setIndex] = useState(0);
  const [glitch, setGlitch] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    let swap = 0, end = 0;
    const timer = setInterval(() => {
      setGlitch(true);
      swap = window.setTimeout(() => setIndex(i => (i + 1) % WORDS.length), reduce ? 0 : 220);
      end = window.setTimeout(() => setGlitch(false), reduce ? 0 : 540);
    }, 3000);
    return () => { clearInterval(timer); clearTimeout(swap); clearTimeout(end); };
  }, [reduce]);
  const lines = WORDS[index].map(word => <span key={word}>{word}</span>);
  return <div aria-hidden className={`${styles.title} ${glitch ? styles.glitch : ""}`}>
    <span className={styles.face}>{lines}</span>
    <span className={styles.sliceTop}>{lines}</span>
    <span className={styles.sliceBottom}>{lines}</span>
  </div>;
}

const TAGLINE: [string, string][] = [["Great animations", "italic block font-normal"], ["for stunning ideas", "block font-semibold"]];

/** Types the tagline letter by letter once the intro is done; the untyped rest holds the layout. */
function TypedTagline({ lines, start }: { lines: [string, string][]; start: boolean }) {
  const reduce = useReducedMotion();
  const total = lines.reduce((n, [text]) => n + text.length, 0);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    if (reduce) { setCount(total); return; }
    let n = 0;
    let dir = 1;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      n += dir;
      setCount(n);
      let wait: number;
      if (dir > 0) {
        // Small random jitter and a pause between lines read as real typing; hold once complete.
        wait = n === total ? 2600 : n === lines[0][0].length ? 320 : 38 + Math.random() * 50;
        if (n === total) dir = -1;
      } else {
        // Delete faster than typing, then rest on the empty line before typing again.
        wait = n === 0 ? 700 : 18;
        if (n === 0) dir = 1;
      }
      timer = setTimeout(tick, wait);
    };
    timer = setTimeout(tick, 450);
    return () => clearTimeout(timer);
  }, [start, reduce, total, lines]);
  let offset = 0;
  return <>{lines.map(([text, className], i) => {
    const shown = Math.max(0, Math.min(text.length, count - offset));
    const active = count >= total ? i === lines.length - 1 : count - offset >= 0 && shown < text.length && (shown > 0 || i === 0 || count - offset === 0);
    offset += text.length;
    return <span key={i} className={className} aria-hidden>
      {text.slice(0, shown)}
      {active && <span className={styles.caret} />}
      <span className="invisible">{text.slice(shown)}</span>
    </span>;
  })}</>;
}
