"use client";

import { GridLines } from "@/components/GridLines";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { RevealPortrait } from "@/components/RevealPortrait";
import { Fragment, useCallback, useRef, type CSSProperties } from "react";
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
  { name: "Adobe After Effects", logo: "/images/tools/after-effects.svg" },
  { name: "Cinema 4D", logo: "/images/tools/cinema4d.svg" },
  { name: "Higgsfield", logo: "/images/tools/higgsfield.png" },
  { name: "Adobe Premiere Pro", logo: "/images/tools/premiere-pro.svg" },
  { name: "Adobe Illustrator", logo: "/images/tools/illustrator.svg" },
];

function ToolIcons() {
  return (
    <div className="mt-10 flex items-center gap-3">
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
      className="font-impact uppercase leading-[0.98] tracking-[-0.035em] whitespace-nowrap"
      style={{ fontSize: "var(--type-section)", marginTop: titleLast ? `max(24px, ${u(32)})` : undefined }}
    />
  );
  const copy = (
    <Split
      by="word"
      text={body}
      className="font-sans font-normal leading-[1.45] tracking-[-0.015em]"
      style={{ fontSize: "clamp(18px, 1.5vw, 22px)", marginTop: titleLast ? undefined : `max(20px, ${u(28)})` }}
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
  const stage = useRef<HTMLDivElement>(null);
  const portrait = useRef<HTMLDivElement>(null);
  const groups = useRef<(HTMLDivElement | null)[]>([]);
  const pieces = useRef<HTMLElement[][]>([]);
  const reduce = useReducedMotion();
  const paint = useCallback((p: number) => {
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
  }, [reduce]);

  useGSAP(() => {
    const sectionEl = section.current;
    if (!sectionEl || !stage.current) return;
    pieces.current = groups.current.map((g) => (g ? [...g.querySelectorAll<HTMLElement>("[data-c]")] : []));
    paint(reduce ? 1 : 0);
    if (reduce) return;
    gsap.fromTo(stage.current, { opacity: 0 }, { opacity: 1, ease: "none", scrollTrigger: { trigger: sectionEl, start: "top bottom", end: "top top", scrub: true } });
    ScrollTrigger.create({ trigger: sectionEl, start: "top 60%", end: "bottom bottom", onUpdate: self => paint(Math.min(1, self.progress * 2.25)) });
    // Overlap: the portrait leads the section, rising over the hero before the About frame arrives.
    if (portrait.current) gsap.fromTo(portrait.current, { y: -180 }, { y: 0, ease: "none", scrollTrigger: { trigger: sectionEl, start: "top bottom", end: "top top", scrub: true } });
  }, { scope: section, dependencies: [paint, reduce], revertOnUpdate: true });

  const side = (fi: number, which: "left" | "right") => {
    const gi = fi * 2 + (which === "left" ? 0 : 1);
    const block = frames[fi][which];
    // Desktop: either side of the portrait, as in Figma. Phone: copy above (left) and below (right) the portrait.
    const place =
      which === "left"
        ? `left-4 right-4 top-[96px] md:left-[max(16px,calc(var(--u)*25))] md:right-auto md:w-[var(--about-side-width)] ${fi ? "md:top-[calc(var(--u)*386)]" : "md:top-[calc(var(--u)*398)]"}`
        : `left-4 right-4 bottom-8 md:bottom-auto md:left-auto md:right-[max(16px,calc(var(--u)*25))] md:w-[var(--about-side-width)] md:top-[calc(var(--u)*398)]`;
    const sideStyle = { "--about-side-width": `min(${u(370)}, calc(50vw - ${u(405)}))` } as CSSProperties;
    return (
      <div
        key={gi}
        ref={(el) => {
          groups.current[gi] = el;
        }}
        className={`absolute z-10 ${place}`}
        style={sideStyle}
      >
        <Block {...block} />
      </div>
    );
  };

  return (
    <section id="about" ref={section} data-nav="light" className="relative h-[160svh] noise-surface text-cobalt motion-reduce:h-[160svh]">
      <div ref={stage} className="sticky top-0 h-svh min-h-[600px] overflow-hidden">
        <GridLines cols={5} rows={4} absolute />
        <div className="relative mx-auto h-full w-full max-w-[160svh] [--u:min(calc(100vw/1440),calc(100svh/900))]">
        <h2 className="sr-only">About</h2>



        <div ref={portrait} aria-hidden className="about-portrait absolute left-1/2 aspect-[3/4] -translate-x-1/2" style={{ top: `max(24px, ${u(24)})`, width: `min(74vw, 72svh, ${u(760)}, calc(100vw - ${u(790)}))` }}>
          <RevealPortrait base="/about/home-portrait-cutout.png" reveal="/about/home-portrait-blindfold-cutout.png" />
        </div>

        {side(0, "left")}
        {side(0, "right")}
        </div>
      </div>
    </section>
  );
}

export { frames as aboutFrames };
