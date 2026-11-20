"use client";

import { GridLines } from "@/components/GridLines";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ParticlePortrait } from "@/components/ParticlePortrait";
import { Fragment, useEffect, useRef } from "react";
import { u } from "@/lib/utils";

// About: one pinned frame with the portrait in the middle while the copy on either side changes as you scroll, in the
// style of Osmo's sticky title effect: letters fade in from the first to the last, then fade out from the last to the
// first while the next set fades in. Copy from the Figma frames.
const frames = [
  {
    left: {
      title: "Motion designer",
      body: "I’m Marcelo, a multidisciplinary 3D artist and 3D Motion Designer based in Dubai, UAE. I began developing my skills six years ago while working and learning in Brazil.",
    },
    right: {
      title: "Based in Dubai",
      titleLast: true,
      body: "From Brazil, now based in Dubai, UAE. I create 3D visuals, motion graphics and animated films for projects around the world.",
    },
  },
];

// One short introduction, revealed as the portrait arrives.
const IN_1: [number, number] = [0.23, 0.36];
const STAGGER = 0.65; // share of a window spent staggering; the rest is each piece's own fade

/** Text split into letters (titles) or words (body), each marked for the scroll fade. Screen readers get the plain text. */
function Split({ text, by, className, style, as: Tag = "p" }: { text: string; by: "char" | "word"; className?: string; style?: React.CSSProperties; as?: "p" | "h2" | "h3" }) {
  return (
    <Tag aria-label={text} className={className} style={style}>
      {text.split(" ").map((word, w) => (
        <Fragment key={w}>
          {w > 0 && " "}
          <span aria-hidden className="inline-block whitespace-nowrap">
            {by === "word" ? (
              <span data-c>{word}</span>
            ) : (
              [...word].map((c, i) => (
                <span key={i} data-c>
                  {c}
                </span>
              ))
            )}
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}

const creativeTools = [
  { name: "Adobe After Effects", logo: "/images/tools/after-effects-blue-white.png" },
  { name: "Cinema 4D", logo: "/images/tools/cinema4d-blue-white.png" },
  { name: "Higgsfield", logo: "/images/tools/higgsfield-blue-white.png" },
  { name: "Adobe Premiere Pro", logo: "/images/tools/premiere-pro-blue-white.png" },
  { name: "Adobe Illustrator", logo: "/images/tools/illustrator-blue-white.png" },
];

function ToolIcons() {
  return (
    <div className="mt-5 flex items-center gap-3">
      <span data-c className="flex h-6 shrink-0 items-center font-sans text-xs font-medium leading-none tracking-[0.07em]">TOOLS:</span>
    <ul aria-label="Creative tools" className="flex flex-wrap items-center gap-2">
      {creativeTools.map(tool => (
        <li key={tool.name} data-c title={tool.name} aria-label={tool.name} className="grid size-6 place-items-center">
          <img src={tool.logo} alt="" aria-hidden width={24} height={24} className="size-6 object-contain" />
        </li>
      ))}
    </ul>
    </div>
  );
}

function Block({ title, body, titleLast, className }: { title: string; body: string; titleLast?: boolean; className?: string }) {
  const heading = (
    <Split
      as="h3"
      by="char"
      text={title}
      className="font-display font-medium uppercase leading-[1.05] tracking-[0.07em]"
      style={{ fontSize: "var(--type-section)", marginTop: titleLast ? `max(10px, ${u(12)})` : undefined }}
    />
  );
  const copy = (
    <Split
      by="word"
      text={body}
      className="font-display font-light leading-[1.4] tracking-[0.025em]"
      style={{ fontSize: "clamp(18px, 1.5vw, 22px)", marginTop: titleLast ? undefined : `max(8px, ${u(10)})` }}
    />
  );
  return (
    <div className={className}>
      {titleLast ? (
        <>
          {copy}
          {heading}
        </>
      ) : (
        <>
          {heading}
          {copy}
        </>
      )}
      {title === "Motion designer" && <ToolIcons />}
    </div>
  );
}

// Opacity for piece i of n inside a window, staggered from the first piece (or from the last when `reverse`).
function staggered(p: number, [a, b]: [number, number], i: number, n: number, reverse: boolean, stagger: number) {
  const span = b - a;
  const order = reverse ? n - 1 - i : i;
  const start = a + span * stagger * (n > 1 ? order / (n - 1) : 0);
  return Math.min(1, Math.max(0, (p - start) / (span * (1 - stagger))));
}

export function About() {
  const section = useRef<HTMLElement>(null);
  const groups = useRef<(HTMLDivElement | null)[]>([]);
  const pieces = useRef<HTMLElement[][]>([]);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start 60%", "end end"] });
  // Routed through a JS transform so framer-motion doesn't hand it to a native ScrollTimeline (wrong range when pinned)
  // Reveal the copy during arrival; keep only a brief hold before the next wipe.
  const progress = useTransform(scrollYProgress, (v) => Math.min(1, v * (reduce ? 1 : 1.8 / .8)));
  const { scrollYProgress: entrance } = useScroll({ target: section, offset: ["start end", "start start"] });
  // Lead the section's entrance, then settle exactly into the pinned portrait position.
  const portraitY = useTransform(entrance, (v) => `${-180 * (1 - v)}px`);

  const paint = (p: number) => {
    const stagger = reduce ? 0 : STAGGER;
    groups.current.forEach((g, gi) => {
      const els = pieces.current[gi];
      if (!g || !els) return;
      els.forEach((el, i) => {
        const o = reduce ? 1 : staggered(p, IN_1, i, els.length, false, stagger);
        el.style.opacity = String(o);
      });
      // Hidden frames shouldn't be read twice or catch clicks
      g.style.visibility = els.some((el) => el.style.opacity !== "0") ? "visible" : "hidden";
    });
  };

  useEffect(() => {
    pieces.current = groups.current.map((g) => (g ? [...g.querySelectorAll<HTMLElement>("[data-c]")] : []));
    paint(progress.get());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useMotionValueEvent(progress, "change", paint);

  const side = (fi: number, which: "left" | "right") => {
    const gi = fi * 2 + (which === "left" ? 0 : 1);
    const block = frames[fi][which];
    // Desktop: either side of the portrait, as in Figma. Phone: copy above (left) and below (right) the portrait.
    const place =
      which === "left"
        ? `left-4 right-4 top-[96px] md:left-[calc(var(--u)*60)] md:right-auto md:w-[calc(var(--u)*370)] ${fi ? "md:top-[calc(var(--u)*386)]" : "md:top-[calc(var(--u)*398)]"}`
        : `left-4 right-4 bottom-8 md:bottom-auto md:left-[calc(var(--u)*1010)] md:right-auto md:w-[calc(var(--u)*370)] md:top-[calc(var(--u)*398)]`;
    return (
      <div
        key={gi}
        ref={(el) => {
          groups.current[gi] = el;
        }}
        className={`absolute z-10 ${place}`}
      >
        <Block {...block} />
      </div>
    );
  };

  return (
    <section id="about" ref={section} data-nav="light" className="relative h-[160svh] bg-bone text-cobalt motion-reduce:h-[160svh]">
      <div className="sticky top-0 h-svh min-h-[600px] overflow-hidden">
        <GridLines absolute />
        <div className="relative mx-auto h-full w-full max-w-[160svh] [--u:min(calc(100vw/1440),calc(100svh/900))]">
        <h2 className="sr-only">About</h2>



        <motion.div aria-hidden className="about-portrait absolute left-1/2 aspect-square -translate-x-1/2" style={{ top: `max(110px, ${u(216)})`, width: `max(320px, ${u(688)})`, y: reduce ? 0 : portraitY }}>
          <ParticlePortrait />
        </motion.div>

        {side(0, "left")}
        {side(0, "right")}
        </div>
      </div>
    </section>
  );
}

export { frames as aboutFrames };
