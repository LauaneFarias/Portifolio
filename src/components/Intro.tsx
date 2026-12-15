"use client";

import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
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
  const root = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLDivElement>(null);
  const background = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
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
    return () => {
      [stop, leave].forEach(clearTimeout);
      root.style.overflow = "";
      getLenis()?.start();
    };
  }, [reduce]);
  useGSAP(() => {
    if (!placement || !logo.current || !background.current || !progress.current) return;
    if (phase === "loading") {
      gsap.fromTo(background.current, { opacity: 0 }, { opacity: 1, duration: .85, ease: "power2.out" });
      gsap.fromTo(logo.current, { opacity: 0, x: placement.x, y: placement.y, scale: 1 }, { opacity: 1, x: placement.x, y: placement.y, scale: 1, duration: .6, ease: "power3.out" });
      gsap.fromTo(progress.current, { scaleX: 0 }, { scaleX: 1, duration: 4.7, ease: "power2.inOut" });
    }
    if (phase === "leaving") {
      gsap.timeline({ onComplete: finish })
        .to(logo.current, { y: placement.targetY, scale: placement.scale, duration: .95, ease: "power3.inOut" }, 0)
        .to(background.current, { opacity: 0, duration: .85, ease: "power2.out" }, 0);
    }
  }, { scope: root, dependencies: [phase, placement], revertOnUpdate: false });
  const finish = () => {
    rememberIntro();
    document.documentElement.style.overflow = "";
    getLenis()?.start();
    setPhase("gone");
    announce("intro", INTRO_DONE);
  };
  if (phase === "checking" || phase === "gone") return null;
  return <div ref={root} aria-hidden className="fixed inset-0 z-[240] pointer-events-none">
    <div ref={background} className="absolute inset-0 noise-surface" />
    {placement && <div ref={logo} className="absolute left-0 top-0" style={{ width: placement.width, height: placement.height, transformOrigin: "50% 50%" }}><Logo3D /></div>}
    <div style={{ backgroundColor: "rgb(242 240 237 / 0.2)" }} className="absolute bottom-[12svh] left-1/2 h-px w-32 -translate-x-1/2 overflow-hidden">
      <div ref={progress} style={{ backgroundColor: "#f2f0ed" }} className="h-full origin-left" />
    </div>
  </div>;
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
    const state = { count: 0 };
    const typing = gsap.to(state, { count: glyphs.length, duration: glyphs.length * .13, ease: "none", snap: { count: 1 }, onUpdate: () => setCount(state.count), onComplete: () => {
      announce("heroTyped", HERO_TYPED);
      gsap.delayedCall(1.4, () => setCaret(false));
    } });
    return () => { typing.kill(); gsap.killTweensOf(state); };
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
    const next = !flipped[i];
    setFlipped((f) => f.map((v, j) => (j === i ? next : v)));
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
              className="text-gradient-ink inline-block"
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
  const element = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (!element.current) return;
    gsap.fromTo(element.current, { autoAlpha: typed || reduce ? 1 : 0, y: typed || reduce ? 0 : y }, { autoAlpha: typed || reduce ? 1 : 0, y: typed || reduce ? 0 : y, duration: 0 });
    if (typed && !reduce) gsap.fromTo(element.current, { autoAlpha: 0, y }, { autoAlpha: 1, y: 0, duration: .9, delay, ease: "power3.out", overwrite: true });
  }, { scope: element, dependencies: [typed, reduce, delay, y], revertOnUpdate: false });
  return (
    <div ref={element} className={className} style={!typed && !reduce ? { opacity: 0, visibility: "hidden", transform: `translateY(${y}px)` } : undefined}>
      {children}
    </div>
  );
}
