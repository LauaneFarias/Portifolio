"use client";

import { GridLines } from "@/components/GridLines";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { cn, u } from "@/lib/utils";

// Each line mixes cuts the way the Figma frames do: Thunder weights (LC or HC) and the wide 42dot Sans.
type Word = { text: string; weight: string; hc?: boolean; wide?: boolean };
const W = (text: string, weight: string, extra: Partial<Word> = {}): Word => ({ text, weight, ...extra });

const services: Word[][] = [
  [W("Scripting", "font-black"), W("Storyboard", "font-bold", { hc: true })],
  [W("AI", "font-extrabold", { wide: true }), W("Motion graphics", "font-black")],
  [W("3D design", "font-extralight"), W("&", "font-extrabold"), W("Animation", "font-semibold")],
];
// Reveal only once the incoming curved panel has uncovered the service copy.
function Lines({ lines, title, revealed, center, compact }: { lines: Word[][]; title: string; revealed: boolean; center?: boolean; compact?: boolean }) {
  const reduce = useReducedMotion();
  const filterId = useId().replace(/:/g, "");
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const displacements = useRef<(SVGFEDisplacementMapElement | null)[]>([]);
  useEffect(() => {
    const reset = () => rows.current.forEach((row, i) => {
      if (row) row.style.filter = "none";
      displacements.current[i]?.setAttribute("scale", "0");
    });
    if (reduce || !revealed) { reset(); return; }
    let frame = 0;
    const start = performance.now();
    rows.current.forEach((row, i) => { if (row) row.style.filter = `url(#${filterId}-${i})`; });
    const tick = (now: number) => {
      const elapsed = now - start;
      displacements.current.forEach((map, i) => {
        const t = Math.max(0, Math.min(1, (elapsed - i * 160) / 1100));
        // Broad ripples stretch the letterforms, then decay to the original outlines.
        const strength = 42 * Math.pow(1 - t, 2) * (0.8 + 0.2 * Math.cos(t * Math.PI * 4));
        map?.setAttribute("scale", String(strength));
      });
      if (elapsed < 1100 + (lines.length - 1) * 160) frame = requestAnimationFrame(tick);
      else reset();
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); reset(); };
  }, [revealed, reduce, filterId, lines.length]);
  return (
    <div className={cn("relative z-10", center && "text-center")}>
      <svg aria-hidden className="pointer-events-none absolute h-0 w-0" focusable="false">
        <defs>
          {lines.map((_, i) => (
            <filter key={i} id={`${filterId}-${i}`} x="-10%" y="-40%" width="120%" height="180%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.008 0.022" numOctaves={1} seed={i + 4} result="wave" />
              <feDisplacementMap ref={(node) => { displacements.current[i] = node; }} in="SourceGraphic" in2="wave" scale={0} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          ))}
        </defs>
      </svg>
      <h2 className="sr-only">{title}</h2>
      <ul aria-hidden className="font-display uppercase text-current" style={{ fontSize: compact ? `max(22px, min(${u(120)}, 9vw))` : `max(40px, min(${u(140)}, 11vw))` }}>
        {lines.map((line, i) => {
          return (
            <li key={i} ref={(node) => { rows.current[i] = node; }} className="whitespace-nowrap leading-[0.97]">
              {line.map((w, j) => (
                <span key={j}>
                  {j > 0 && " "}
                  <span className="inline-block overflow-hidden align-bottom" style={{ paddingBlock: "0.06em", marginBlock: "-0.06em" }}>
                    <motion.span
                      className={cn("inline-block", w.weight, w.hc && "thunder-hc", w.wide && "font-wide")}
                      initial={false}
                      animate={{ y: reduce || revealed ? "0%" : "115%", opacity: reduce || revealed ? 1 : 0 }}
                      transition={{ duration: reduce ? 0 : 0.85, delay: reduce || !revealed ? 0 : i * 0.16 + j * 0.075, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {w.text}
                    </motion.span>
                  </span>
                </span>
              ))}
            </li>
          );
        })}
      </ul>
      {/* Plain text for screen readers */}
      <p className="sr-only">{lines.map((l) => l.map((w) => w.text).join(" ")).join(", ")}</p>
    </div>
  );
}

/** Faces emerge from depth, then drift softly behind the service copy. */
function Ghost({ children, className, delay = 0, reverse = false }: { children: React.ReactNode; className?: string; delay?: number; reverse?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      className={cn("pointer-events-none", className)}
      initial={reduce ? false : { opacity: 0, scale: 0.55, z: -180, y: reverse ? 45 : -45, filter: "blur(16px)" }}
      whileInView={{ opacity: 0.85, scale: 1, z: 0, y: 0, filter: "blur(0px)" }}
      viewport={{ once: false, amount: 0.15 }}
      transition={{ duration: reduce ? 0 : 2.4, delay: reduce ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        animate={{ y: 0, rotate: 0 }}
        whileInView={reduce ? undefined : { y: [0, reverse ? 14 : -14, 0], rotate: [0, reverse ? -3 : 3, 0] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut", delay }}
      >{children}</motion.div>
    </motion.div>
  );
}

const collaborators: Word[][] = [
  [W("The End,", "font-black"), W("Porto Rocha", "font-bold", { hc: true })],
  [W("Andus", "font-extrabold", { wide: true }), W("FP7McCann", "font-black")],
  [W("Publicis", "font-extralight"), W("&", "font-extrabold"), W("Them Again", "font-semibold")],
];

function curvedWipe(p: number) {
    // A convex leading edge rises through the viewport, flattening as it settles.
    const edge = 101 - p * 102;
    const curve = 36 * Math.sin(Math.PI * p);
    const points = Array.from({ length: 33 }, (_, i) => {
      const x = i / 32;
      return `${x * 100}% ${edge - curve * 4 * x * (1 - x)}%`;
    });
    return `polygon(${points.join(",")},100% 100%,0% 100%)`;
}

function EyeVideo({ className }: { className: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    let visible = false;
    const sync = () => {
      if (visible && !document.hidden) {
        if (!element.getAttribute("src")) element.src = "/videos/eye.mp4";
        element.play().catch(() => {});
      } else element.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); element.pause(); };
  }, []);
  return <video ref={video} poster="/images/eye.png" muted loop playsInline preload="none" className={className} />;
}

function Collaborators() {
  const transition = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: transition, offset: ["start start", "end end"] });
  const reveal = useTransform(scrollYProgress, p => Math.min(1, p * 3));
  const clipPath = useTransform(reveal, curvedWipe);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => { setRevealed(reveal.get() >= 0.65); }, [reveal]);
  useMotionValueEvent(reveal, "change", (p) => {
    if (p >= 0.65) setRevealed(true);
    else if (p < 0.1) setRevealed(false);
  });
  return (
    <div ref={transition} className="relative -mt-[120svh] h-[220svh] motion-reduce:mt-0 motion-reduce:h-auto">
    <motion.div data-nav="light" style={{ clipPath: reduce ? "none" : clipPath }} className="collaborators-panel sticky top-0 flex h-svh min-h-[480px] items-center justify-center overflow-hidden bg-bone px-5 text-cobalt">
      <GridLines absolute />
      <motion.div aria-hidden className="pointer-events-none absolute left-0 top-0 w-[30vw] max-w-[510px]"
        initial={false} animate={{ y: revealed ? 0 : -60 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>
        {reduce ? <Image src="/images/eye.png" alt="" width={709} height={552} className="h-auto w-full" /> : <EyeVideo className="aspect-[709/552] w-full object-cover opacity-75 mix-blend-multiply [mask-image:radial-gradient(ellipse,black_35%,transparent_72%)]" />}
      </motion.div>
      <motion.div aria-hidden className="pointer-events-none absolute bottom-0 right-0 w-[30vw] max-w-[510px]"
        initial={false} animate={{ y: revealed ? 0 : 60 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>
        {reduce ? <Image src="/images/eye.png" alt="" width={709} height={552} className="h-auto w-full -scale-x-100" /> : <EyeVideo className="-scale-x-100 aspect-[709/552] w-full object-cover opacity-75 mix-blend-multiply [mask-image:radial-gradient(ellipse,black_35%,transparent_72%)]" />}
      </motion.div>
      <Lines lines={collaborators} title="Brands and collaborators" revealed={revealed} center compact />
    </motion.div>
    </div>
  );
}

/** Services retain their own panel; collaborators follow in their own full-height panel. */
export function Clients({ overlap = false }: { overlap?: boolean }) {
  const transition = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: transition, offset: ["start start", "end end"] });
  const entrance = useTransform(scrollYProgress, (p) => Math.min(1, p * 2));
  const [revealed, setRevealed] = useState(false);
  useEffect(() => { setRevealed(entrance.get() >= 0.65); }, [entrance]);
  useMotionValueEvent(entrance, "change", (p) => {
    if (p >= 0.65) setRevealed(true);
    else if (p < 0.1) setRevealed(false);
  });
  const clipPath = useTransform(entrance, curvedWipe);
  return (
    <section id="clients" className={cn("relative text-bone", overlap && "-mt-[100svh] motion-reduce:mt-0")}>
      <div ref={transition} className="relative h-[220svh] motion-reduce:h-auto">
      <motion.div data-nav="dark" style={{ clipPath: reduce ? "none" : clipPath }} className="sticky top-0 flex h-svh min-h-[560px] items-center justify-center overflow-hidden bg-cobalt px-5 [perspective:1000px]">
        <GridLines absolute />
        <Ghost className="absolute left-0 top-0 origin-center mix-blend-luminosity" delay={0.1}>
          <Image src="/images/scream-ghost.png" alt="" width={937} height={1678} className="h-auto" style={{ width: `max(90px, ${u(161)})` }} />
        </Ghost>
        <Ghost className="absolute bottom-0 right-0 origin-center mix-blend-luminosity" delay={0.55} reverse>
          <Image src="/images/scream-ghost.png" alt="" width={937} height={1678} className="h-auto -scale-x-100" style={{ width: `max(84px, ${u(148)})` }} />
        </Ghost>
        <Lines lines={services} title="What I do" revealed={revealed} />
      </motion.div>
      </div>
      <Collaborators />
    </section>
  );
}
