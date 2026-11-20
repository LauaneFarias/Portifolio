"use client";

import { GridLines } from "@/components/GridLines";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { about, journey, numbers, services, type Milestone, type Stat } from "@/lib/story";
import { poster, works } from "@/lib/work";
import { cn, ud } from "@/lib/utils";

// The story between the hero and the work, told as vertical chapters joined by one thin line that draws itself as
// you scroll, like a camera following a thread through space:
//   About     (bone)   the statement flies past the camera, then the samurai and who Oddcelo is
//   Numbers   (cobalt) three big counters at different depths
//   Journey   (bone)   the title zooms through, then a timeline of years down the line
//   What I do (navy)   services drift in from far away through a field of stars, then the camera passes through them
// Each chapter draws its own piece of the line in its own colour; the pieces meet at the chapter edges.
// Copy and facts live in src/lib/story.ts.

const ease = [0.22, 1, 0.36, 1] as const;

// ── The thread ────────────────────────────────────────────────────────────────────────────────────────────────────

type Pt = [number, number]; // x in % of the chapter's width, y in % of its height

/** Smooth curve through the points (Catmull-Rom converted to cubic Béziers). */
function smoothPath(pts: Pt[]) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/** One chapter's piece of the line. It is drawn up to the middle of the screen, with a dot at its tip,
 *  and uses the chapter's text colour. With reduced motion the whole line shows at once.
 *  The SVG works in real pixels (re-measured on resize): a stretched viewBox would turn the dash used to draw
 *  the line into visible dashes on tall chapters. */
function Thread({ points }: { points: Pt[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const d = useMemo(
    () => (size ? smoothPath(points.map(([x, y]) => [(x / 100) * size.w, (y / 100) * size.h])) : ""),
    [points, size],
  );
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start center", "end center"] });
  const draw = useSpring(scrollYProgress, { stiffness: 90, damping: 24, restDelta: 0.0005 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const placeDot = (v: number) => {
    const p = path.current;
    const el = dot.current;
    if (!p || !el || !d) return;
    const pt = p.getPointAtLength(Math.min(1, Math.max(0, v)) * p.getTotalLength());
    el.style.transform = `translate(${pt.x}px, ${pt.y}px) translate(-50%, -50%)`;
    el.style.opacity = v > 0.002 && v < 0.998 ? "1" : "0";
  };
  useMotionValueEvent(draw, "change", placeDot);
  useEffect(() => placeDot(draw.get()), [d]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 z-20">
      {size && (
        <svg width={size.w} height={size.h} className="absolute inset-0 overflow-visible">
          <path d={d} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={1} />
          <motion.path ref={path} d={d} fill="none" stroke="currentColor" strokeWidth={1.6} style={{ pathLength: reduce ? 1 : draw }} />
        </svg>
      )}
      {!reduce && (
        <span ref={dot} className="absolute left-0 top-0 size-2.5 rounded-full bg-current opacity-0 outline-[6px] outline-current/20" />
      )}
    </div>
  );
}

// ── Shared pieces ─────────────────────────────────────────────────────────────────────────────────────────────────

const eyebrow = "font-mono text-[11px] uppercase tracking-[0.3em] opacity-70";

/** Bone squares that break the bottom corners of the samurai into pixels (Figma coords inside the 674×895 image). */
const pixels = [
  [619, 840], [564, 791], [619, 736], [564, 681], [619, 681], [509, 840],
  [0, 840], [55, 785], [0, 730], [55, 675], [0, 620],
];

/** Frosted-glass squares that flicker over the samurai on a fixed grid, like a lens scanning the image.
 *  Each is a square (1–3 cells); position, size, lifetime and the gap before the next one are random. */
const GLASS = { cell: 55, cols: 11, rows: 14, top: 2, max: 5 }; // cell in the 674×895 image units
type Tile = { id: number; c: number; r: number; w: number };
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));
const SIZES = [1, 2, 2, 2, 3];

function GlassTiles({ active }: { active: boolean }) {
  const reduce = useReducedMotion();
  const [tiles, setTiles] = useState<Tile[]>([]);
  const nextId = useRef(0); // survives restarts so keys never repeat while old tiles fade out

  useEffect(() => {
    if (!active || reduce) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (fn: () => void, ms: number) => {
      const t = setTimeout(() => (timers.delete(t), fn()), ms);
      timers.add(t);
    };
    const spawn = () => {
      const w = SIZES[randInt(0, SIZES.length - 1)];
      const tile = { id: ++nextId.current, w, c: randInt(1, GLASS.cols - w), r: randInt(GLASS.top, GLASS.rows - w) };
      setTiles((t) => [...t.slice(-(GLASS.max - 1)), tile]);
      later(() => setTiles((t) => t.filter((x) => x.id !== tile.id)), rand(120, 520));
      later(spawn, rand(40, 180));
    };
    spawn();
    return () => timers.forEach(clearTimeout);
  }, [active, reduce]);

  const place = ({ c, r, w }: Tile) => ({
    left: `${((c * GLASS.cell) / 674) * 100}%`,
    top: `${((r * GLASS.cell) / 895) * 100}%`,
    width: `${((w * GLASS.cell) / 674) * 100}%`,
    height: `${((w * GLASS.cell) / 895) * 100}%`,
  });

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <AnimatePresence>
        {tiles.map((t) => (
          <motion.span
            key={t.id}
            className="absolute border border-white/45 bg-white/10 [backdrop-filter:blur(9px)_brightness(1.2)_saturate(0.85)]"
            style={place(t)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.08, ease: "linear" }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Tracks a scroll range and reports whether it is inside [from, to]. */
function useBetween(progress: MotionValue<number>, from: number, to: number) {
  const [inside, setInside] = useState(false);
  useMotionValueEvent(progress, "change", (v) => setInside(v >= from && v <= to));
  return inside;
}

/** Scroll progress through `ref` for the given offsets. Passed through a plain function transform on purpose: fed straight
 *  from useScroll, framer-motion hands opacity to a native ScrollTimeline, which mapped the wrong range inside these
 *  sticky stages (the statement stayed visible over the About copy). */
function useProgress(ref: React.RefObject<HTMLElement | null>, offset: NonNullable<Parameters<typeof useScroll>[0]>["offset"]) {
  const { scrollYProgress } = useScroll({ target: ref, offset });
  return useTransform(scrollYProgress, (v) => v);
}

// ── 01 About ──────────────────────────────────────────────────────────────────────────────────────────────────────

function About() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const p = useProgress(ref, ["start start", "end end"]);

  // The statement grows past the camera and fades; then the samurai and the copy rise in.
  const statementScale = useTransform(p, [0, 0.42], [1, reduce ? 1 : 7]);
  const statementOpacity = useTransform(p, [0.18, 0.4], [1, 0]);
  const aboutOpacity = useTransform(p, [0.36, 0.52], [0, 1]);
  const aboutY = useTransform(p, [0.36, 0.56], [reduce ? 0 : 90, 0]);
  const figureScale = useTransform(p, [0.36, 1], [reduce ? 1 : 0.88, 1.04]);
  const glassOn = useBetween(p, 0.45, 1);

  return (
    <section ref={ref} id="about" data-nav="light" className="grid-scope relative h-[300svh] bg-bone text-cobalt">
      <GridLines />
      <Thread points={[[6, 0], [30, 9], [70, 16], [82, 28], [58, 40], [24, 50], [14, 64], [40, 78], [50, 100]]} />

      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.h2
          style={{ scale: statementScale, opacity: statementOpacity }}
          className="absolute inset-0 grid place-content-center px-5 text-center font-display font-black uppercase leading-[0.95] will-change-transform"
        >
          <span style={{ fontSize: ud(150) }}>
            <span className="block">
              The bold <span className="font-extralight">creativity</span>
            </span>
            <span className="block">
              <span className="font-medium">that only a</span> Brazilian
            </span>
            <span className="block">
              <span className="font-light">can deliver</span> to you.
            </span>
          </span>
        </motion.h2>

        <motion.div
          style={{ opacity: aboutOpacity, y: aboutY }}
          className="absolute inset-0 flex flex-col items-center justify-center gap-8 px-5 pt-20 md:flex-row md:gap-[6vw] md:pt-0"
        >
          <motion.div
            style={{ scale: figureScale, aspectRatio: "674 / 895" }}
            className="relative h-[42svh] shrink-0 md:h-[min(76svh,52vw)]"
          >
            <Image src="/images/samurai.png" alt="Blue samurai mask artwork by Oddcelo" fill sizes="(min-width: 768px) 40vw, 60vw" className="object-cover" />
            <GlassTiles active={glassOn} />
            {pixels.map(([x, y]) => (
              <span
                key={`${x}-${y}`}
                aria-hidden
                className="absolute bg-bone"
                style={{ left: `${(x / 674) * 100}%`, top: `${(y / 895) * 100}%`, width: `${(55 / 674) * 100}%`, height: `${(55 / 895) * 100}%` }}
              />
            ))}
          </motion.div>

          <div className="max-w-[34rem]">
            <p className={eyebrow}>About · Based in Dubai</p>
            <h3 className="mt-3 font-display font-black uppercase leading-[0.9]" style={{ fontSize: `max(56px, ${ud(140)})` }}>
              {about.heading.map((line, i) => (
                <span key={line} className={cn("block", i === 1 && "font-extralight")}>
                  {line}
                </span>
              ))}
            </h3>
            <p className="mt-5 text-[15px] leading-relaxed md:text-[17px]">{about.body}</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ── 02 Numbers ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Counts up once when it scrolls into view. Years count up from a little earlier rather than from zero. */
function Counter({ stat }: { stat: Stat }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const start = stat.value > 1900 ? stat.value - 24 : 0;
  const [n, setN] = useState(reduce ? stat.value : start);

  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(start, stat.value, { duration: 1.8, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => controls.stop();
  }, [inView, reduce, start, stat.value]);

  return (
    <span ref={ref} className="tabular-nums">
      {n}
      {stat.suffix}
    </span>
  );
}

// Desktop spots for the three counters (left / top in %, type size, parallax depth).
const STAT_SPOTS = [
  { l: "8%", t: "24%", size: 230, depth: 1 },
  { l: "40%", t: "52%", size: 300, depth: 1.8 },
  { l: "70%", t: "14%", size: 200, depth: 0.6 },
];

function StatItem({ stat, index, progress }: { stat: Stat; index: number; progress: MotionValue<number> }) {
  const spot = STAT_SPOTS[index % STAT_SPOTS.length];
  const reduce = useReducedMotion();
  const y = useTransform(progress, [0, 1], reduce ? [0, 0] : [140 * spot.depth, -140 * spot.depth]);
  return (
    <motion.li
      style={{ y, ...({ "--l": spot.l, "--t": spot.t } as React.CSSProperties) }}
      className="md:absolute md:left-(--l) md:top-(--t)"
    >
      <p className={eyebrow}>{stat.label}</p>
      <p className="font-display font-extralight leading-[0.85]" style={{ fontSize: `max(96px, ${ud(spot.size)})` }}>
        <Counter stat={stat} />
      </p>
    </motion.li>
  );
}

function Numbers() {
  const ref = useRef<HTMLElement>(null);
  const scrollYProgress = useProgress(ref, ["start end", "end start"]);
  return (
    <section ref={ref} id="numbers" data-nav="dark" className="grid-scope relative overflow-hidden bg-cobalt px-5 py-[18svh] text-bone md:h-[170svh] md:p-0">
      <GridLines />
      <Thread points={[[50, 0], [62, 12], [88, 30], [70, 52], [20, 62], [8, 76], [30, 90], [50, 100]]} />
      <h2 className={cn(eyebrow, "relative z-10 md:absolute md:left-[8%] md:top-[12%]")}>By the numbers</h2>
      <ul className="relative z-10 mt-10 flex flex-col gap-14 md:static md:mt-0 md:block md:h-full">
        {numbers.map((stat, i) => (
          <StatItem key={stat.label} stat={stat} index={i} progress={scrollYProgress} />
        ))}
      </ul>
    </section>
  );
}

// ── 03 Journey ────────────────────────────────────────────────────────────────────────────────────────────────────

// "THE JOURNEY" set like the wordmark: heavy letters with thin italics mixed in.
const JOURNEY_TITLE: { ch: string; thin?: boolean }[] = [..."THE JOURNEY"].map((ch, i) => ({ ch, thin: [2, 5, 9].includes(i) }));

function JourneyTitle() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const p = useProgress(ref, ["start start", "end start"]);
  const scale = useTransform(p, [0, 1], [1, reduce ? 1 : 4.5]);
  const opacity = useTransform(p, [0, 0.55, 1], [1, 0.25, 0]);
  const subY = useTransform(p, [0, 1], [0, reduce ? 0 : 260]);

  return (
    <div ref={ref} className="relative h-[170svh]">
      <div className="sticky top-0 grid h-svh place-content-center overflow-hidden text-center">
        <motion.h2 style={{ scale, opacity }} className="font-display font-black uppercase leading-none will-change-transform">
          <span className="whitespace-nowrap" style={{ fontSize: `max(64px, ${ud(260)})` }}>
            {JOURNEY_TITLE.map((g, i) =>
              g.ch === " " ? (
                " "
              ) : (
                <span key={i} className={g.thin ? "font-extralight" : undefined} style={g.thin ? { fontVariationSettings: "'ital' 14" } : undefined}>
                  {g.ch}
                </span>
              ),
            )}
          </span>
        </motion.h2>
        <motion.p style={{ y: subY }} className="mt-4 font-display font-light uppercase tracking-[0.5em]" >
          Frame by frame
        </motion.p>
      </div>
    </div>
  );
}

function MilestoneRow({ m, index }: { m: Milestone; index: number }) {
  const reduce = useReducedMotion();
  const flip = index % 2 === 1;
  const film = m.slug ? works.find((w) => w.slug === m.slug) : undefined;
  const from = (dx: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: dx });

  return (
    <li className="grid min-h-[70svh] items-center gap-6 md:grid-cols-2 md:gap-[8vw]">
      <motion.p
        initial={from(flip ? 60 : -60)}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ amount: 0.6 }}
        transition={{ duration: 0.9, ease }}
        className={cn("font-display font-extralight leading-none tabular-nums", flip ? "md:order-2" : "md:justify-self-end")}
        style={{ fontSize: `max(88px, ${ud(220)})` }}
      >
        {m.year}
      </motion.p>
      <motion.div
        initial={from(flip ? -40 : 40)}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ amount: 0.6 }}
        transition={{ duration: 0.9, ease, delay: 0.12 }}
        className={cn("max-w-sm", flip && "md:justify-self-end md:text-right")}
      >
        <p className={eyebrow}>{m.label}</p>
        {film && (
          <div className={cn("relative mt-3 w-48 overflow-hidden bg-navy", flip && "md:ml-auto")} style={{ aspectRatio: `${film.width} / ${film.height}` }}>
            <Image src={poster(film)} alt="" fill sizes="192px" className="object-cover" />
          </div>
        )}
        <p className="mt-3 text-[16px] leading-relaxed md:text-[18px]">{m.text}</p>
      </motion.div>
    </li>
  );
}

// The line runs down the middle of the timeline, swaying gently between the years.
function journeyPoints(): Pt[] {
  const pts: Pt[] = [[50, 0], [50, 22], [50, 30]];
  const n = journey.length;
  for (let i = 0; i < n; i++) pts.push([i % 2 ? 54 : 46, 34 + ((i + 0.5) / n) * 62]);
  pts.push([50, 100]);
  return pts;
}

function Journey() {
  const points = useMemo(journeyPoints, []);
  return (
    <section id="journey" data-nav="light" className="grid-scope relative bg-bone text-cobalt">
      <GridLines />
      <Thread points={points} />
      <JourneyTitle />
      <ol className="relative z-10 px-5 pb-[20svh] md:px-[8vw]">
        {journey.map((m, i) => (
          <MilestoneRow key={m.year + m.label} m={m} index={i} />
        ))}
      </ol>
    </section>
  );
}

// ── 04 What I do ──────────────────────────────────────────────────────────────────────────────────────────────────

// A fixed scatter of stars (same on server and client, so no hydration mismatch).
const STARS = Array.from({ length: 80 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { x: r(1) * 100, y: r(2) * 100, s: r(3) < 0.15 ? 3 : r(3) < 0.5 ? 2 : 1, near: r(4) > 0.6 };
});

// Where each service settles (offset from centre, in vw / svh) and its type size.
const SERVICE_SPOTS = [
  { x: -22, y: -6, size: 72 },
  { x: 18, y: -16, size: 56 },
  { x: -4, y: 4, size: 96 },
  { x: 24, y: 14, size: 64 },
  { x: -20, y: 22, size: 80 },
  { x: 6, y: 30, size: 48 },
];

function ServiceWord({ word, index, progress }: { word: string; index: number; progress: MotionValue<number> }) {
  const spot = SERVICE_SPOTS[index % SERVICE_SPOTS.length];
  const reduce = useReducedMotion();
  const start = 0.08 + index * 0.07;
  const scale = useTransform(progress, [start, start + 0.28], [reduce ? 1 : 0.15, 1]);
  const opacity = useTransform(progress, [start, start + 0.18], [0, 1]);
  return (
    <motion.li
      style={{ scale, opacity, left: `calc(50% + ${spot.x}vw)`, top: `calc(50% + ${spot.y}svh)`, fontSize: `max(26px, ${ud(spot.size)})` }}
      className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-display font-light uppercase leading-none"
    >
      {word}
    </motion.li>
  );
}

function Services() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const p = useProgress(ref, ["start start", "end end"]);
  // Stars stream outward as the camera moves forward; near ones faster. At the end the camera passes through everything.
  const farScale = useTransform(p, [0, 1], [1, reduce ? 1 : 1.6]);
  const nearScale = useTransform(p, [0, 1], [1, reduce ? 1 : 2.6]);
  const fieldScale = useTransform(p, [0.8, 1], [1, reduce ? 1 : 3.2]);
  const fieldOpacity = useTransform(p, [0.82, 1], [1, 0]);
  const titleY = useTransform(p, [0, 0.15], [reduce ? 0 : -40, 0]);

  return (
    <section ref={ref} id="services" data-nav="dark" className="grid-scope relative h-[300svh] bg-navy text-bone">
      <GridLines />
      <Thread points={[[50, 0], [20, 14], [8, 30], [40, 44], [92, 40], [70, 58], [30, 70], [62, 86], [96, 100]]} />

      <div className="sticky top-0 h-svh overflow-hidden">
        {[false, true].map((near) => (
          <motion.div key={String(near)} aria-hidden style={{ scale: near ? nearScale : farScale }} className="absolute inset-0">
            {STARS.filter((s) => s.near === near).map((s, i) => (
              <span
                key={i}
                className="absolute rounded-full bg-bone"
                style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, opacity: near ? 0.7 : 0.35 }}
              />
            ))}
          </motion.div>
        ))}

        <motion.div style={{ scale: fieldScale, opacity: fieldOpacity }} className="absolute inset-0">
          <motion.h2
            style={{ y: titleY, fontSize: `max(48px, ${ud(150)})` }}
            className="absolute inset-x-0 top-[12svh] text-center font-display font-black uppercase leading-none"
          >
            What I do
          </motion.h2>
          <ul>
            {services.map((s, i) => (
              <ServiceWord key={s} word={s} index={i} progress={p} />
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}

export function Story() {
  return (
    <div id="story">
      <About />
      <Numbers />
      <Journey />
      <Services />
    </div>
  );
}
