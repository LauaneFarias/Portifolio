"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { getLenis } from "@/components/SmoothScroll";
import { glyphVariation, type Glyph } from "@/lib/wordmark";

// Intro sequence: logo stack loader → ODDCELO types in → rest of the hero reveals.
// Steps are announced as flags on <html> (data-intro, data-hero-typed) plus window events, so late mounts still see them.
const INTRO_DONE = "intro:done";
const HERO_TYPED = "hero:typed";
// Keep completion only for this document: client navigation skips the intro,
// but a full reload creates a fresh module and plays it again.
let introCompleted = false;

function hasSeenIntro() {
  return introCompleted;
}

function rememberIntro() {
  introCompleted = true;
}

function useFlag(attr: "intro" | "heroTyped", event: string) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (document.documentElement.dataset[attr] === "done") return setOn(true);
    const handle = () => setOn(true);
    window.addEventListener(event, handle);
    return () => window.removeEventListener(event, handle);
  }, [attr, event]);
  return on;
}

function announce(attr: "intro" | "heroTyped", event: string) {
  document.documentElement.dataset[attr] = "done";
  window.dispatchEvent(new Event(event));
}

/** True once the loader has lifted, so first-screen motion can wait for it. */
export function useIntroDone() {
  return useFlag("intro", INTRO_DONE);
}

const Logo3D = dynamic(() => import("@/components/Logo3D"), { ssr: false });

/** Full-screen 3D logo, shrinking into the header as the hero appears. */
export function Loader() {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"checking" | "loading" | "leaving" | "gone">("checking");
  const [placement, setPlacement] = useState<{ width: number; height: number; x: number; y: number; targetY: number; scale: number } | null>(null);
  useEffect(() => {
    const measure = () => {
      const unit = Math.min(window.innerWidth, 1600) / 1440;
      const width = Math.max(120, Math.min(window.innerWidth * .17, 300));
      const height = width * 79.1885 / 65;
      const targetWidth = Math.max(30, unit * 39);
      const targetHeight = Math.max(36, unit * 47);
      setPlacement({ width, height, x: (window.innerWidth - width) / 2,
        y: (window.innerHeight - height) / 2,
        targetY: Math.max(14, unit * 24) + targetHeight / 2 - height / 2,
        scale: targetWidth / width });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  useEffect(() => {
    if (reduce === null) return;
    if (reduce || hasSeenIntro()) {
      rememberIntro();
      setPhase("gone");
      announce("intro", INTRO_DONE);
      announce("heroTyped", HERO_TYPED);
      return;
    }
    setPhase("loading");
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const stop = setTimeout(() => getLenis()?.stop(), 0);
    const leave = setTimeout(() => setPhase("leaving"), 4900);
    const done = setTimeout(() => setPhase("gone"), 5900);
    return () => {
      [stop, leave, done].forEach(clearTimeout);
      root.style.overflow = "";
      getLenis()?.start();
    };
  }, [reduce]);
  const finish = () => {
    rememberIntro();
    document.documentElement.style.overflow = "";
    getLenis()?.start();
    setPhase("gone");
    announce("intro", INTRO_DONE);
  };
  return <AnimatePresence onExitComplete={finish}>
    {(phase === "loading" || phase === "leaving") && <motion.div key="loader" aria-hidden
      className="fixed inset-0 z-[240] pointer-events-none"
      exit={{ opacity: 0, transition: { duration: .15 } }}>
      <motion.div className="absolute inset-0 bg-linear-to-b from-navy to-cobalt"
        animate={{ opacity: phase === "leaving" ? 0 : 1 }} transition={{ duration: .85 }} />
      {placement && <motion.div className="absolute left-0 top-0"
        style={{ width: placement.width, height: placement.height, transformOrigin: "50% 50%" }}
        initial={{ opacity: 0, x: placement.x, y: placement.y, scale: 1 }}
        animate={{ opacity: 1, x: placement.x, y: phase === "leaving" ? placement.targetY : placement.y, scale: phase === "leaving" ? placement.scale : 1 }}
        transition={{ duration: phase === "leaving" ? .95 : .6, ease: [.76, 0, .24, 1] }}>
        <Logo3D />
      </motion.div>}
      <div style={{ opacity: phase === "leaving" ? 0 : 1 }} className="absolute bottom-[12svh] left-1/2 h-px w-32 -translate-x-1/2 overflow-hidden bg-bone/20">
        <motion.div className="h-full origin-left bg-bone" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 4.7, ease: [.65, 0, .35, 1] }} />
      </div>
    </motion.div>}
  </AnimatePresence>;
}


const WEIGHTS: Record<string, number> = { "font-black": 900, "font-medium": 500, "font-normal": 400, "font-extralight": 200 };
const baseWeight = (g: Glyph) => WEIGHTS[g.className] ?? 900;

/** Types the wordmark in glyph by glyph once the loader has gone, with a blinking caret. Hidden glyphs keep their width, so nothing shifts.
 *  Once typed, hovering a glyph flips it between heavy and thin; each glyph sits in a box sized to its resting width so the word never reflows. */
export function TypedWordmark({ glyphs, style }: { glyphs: Glyph[]; style: React.CSSProperties }) {
  const ready = useFlag("intro", INTRO_DONE);
  const reduce = useReducedMotion();
  const [count, setCount] = useState(0);
  const [caret, setCaret] = useState(true);
  const [flipped, setFlipped] = useState<boolean[]>(() => glyphs.map(() => false));
  const [widths, setWidths] = useState<number[] | null>(null);
  const glyphRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (!ready) return;
    if (reduce) {
      setCount(glyphs.length);
      setCaret(false);
      announce("heroTyped", HERO_TYPED);
      return;
    }
    let i = 0;
    let hideCaret: ReturnType<typeof setTimeout>;
    const type = setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= glyphs.length) {
        clearInterval(type);
        announce("heroTyped", HERO_TYPED);
        hideCaret = setTimeout(() => setCaret(false), 1400);
      }
    }, 130);
    return () => {
      clearInterval(type);
      clearTimeout(hideCaret);
    };
  }, [ready, reduce, glyphs.length]);

  // Resting glyph widths, re-measured when fonts load or the viewport (and so the type size) changes.
  useEffect(() => {
    const measure = () => setWidths(glyphRefs.current.map((el) => el?.getBoundingClientRect().width ?? 0));
    document.fonts.ready.then(measure);
    window.addEventListener("resize", measure);
    const pending = timers.current;
    return () => {
      window.removeEventListener("resize", measure);
      pending.forEach(clearTimeout);
    };
  }, []);

  const flip = (i: number) => {
    if (reduce || count < glyphs.length) return;
    setFlipped((f) => f.map((v, j) => (j === i ? !v : v)));
    clearTimeout(timers.current[i]);
    timers.current[i] = setTimeout(() => setFlipped((f) => f.map((v, j) => (j === i ? false : v))), 1800);
  };

  const caretAt = Math.max(count - 1, 0);

  return (
    <p aria-hidden className="whitespace-nowrap font-display uppercase leading-[0.9]" style={style}>
      {glyphs.map((g, i) => {
        const weight = flipped[i] ? (baseWeight(g) >= 500 ? 200 : 900) : baseWeight(g);
        return (
          <span
            key={i}
            className="relative inline-flex justify-center"
            style={{ width: widths?.[i] }}
            onPointerEnter={() => flip(i)}
          >
            <span
              ref={(el) => {
                glyphRefs.current[i] = el;
              }}
              className="text-gradient-ink inline-block transition-[font-weight] duration-500 ease-out"
              style={{ transform: g.transform, fontWeight: weight, visibility: i < count ? "visible" : "hidden", ...glyphVariation(g) }}
            >
              {g.char}
            </span>
            {caret && ready && i === caretAt && (
              <span
                className="animate-caret absolute top-[8%] h-[84%] w-[0.05em] bg-cobalt"
                style={{ left: count === 0 ? 0 : "calc(100% + 0.04em)" }}
              />
            )}
          </span>
        );
      })}
    </p>
  );
}

/** Reveals its children after the wordmark has finished typing. */
export function AfterTyping({ children, className, delay = 0, y = 24 }: { children: React.ReactNode; className?: string; delay?: number; y?: number }) {
  const typed = useFlag("heroTyped", HERO_TYPED);
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      animate={typed ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay }}
    >
      {children}
    </motion.div>
  );
}
