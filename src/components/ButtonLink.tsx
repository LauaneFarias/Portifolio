"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

// Arrow box on the left at rest. On hover/focus it breaks up into pixels, the label slides left,
// and the box rebuilds pixel by pixel on the right — echoing the samurai's pixel squares.
// A wave of pixels also sweeps across the whole button each time it's entered or left.
const tones = {
  cobalt: { box: "bg-cobalt text-bone", label: "bg-cobalt text-bone", pixel: "bg-bone" },
  bone: { box: "bg-bone text-cobalt", label: "bg-bone text-cobalt", pixel: "bg-cobalt" },
  outline: { box: "bg-cobalt text-bone", label: "border border-current", pixel: "bg-cobalt" },
};

const sizes = { md: "[--box:3rem]", sm: "[--box:2.75rem]" };

// 4×4 cells, popped in this scattered order so the dissolve reads as pixels rather than a wipe.
const ORDER = [5, 12, 2, 9, 14, 0, 7, 11, 3, 15, 6, 10, 1, 13, 4, 8];
const CELL_STEP_MS = 16;

function PixelBox({ side, className, icon }: { side: "start" | "end"; className: string; icon: React.ReactNode }) {
  const atRest = side === "start";
  const shown = "opacity-100";
  const hidden = "opacity-0";
  const visibleClass = atRest
    ? `${shown} group-hover:opacity-0 group-focus-visible:opacity-0`
    : `${hidden} group-hover:opacity-100 group-focus-visible:opacity-100`;

  return (
    <span aria-hidden className={cn("absolute top-0 h-full w-(--box)", atRest ? "left-0" : "right-0", className.split(" ").filter((c) => c.startsWith("text-")))}>
      {ORDER.map((o, i) => (
        <span
          key={i}
          className={cn("absolute transition-opacity duration-0", className, visibleClass)}
          style={{
            left: `${(i % 4) * 25}%`,
            top: `${Math.floor(i / 4) * 25}%`,
            width: "25.5%",
            height: "25.5%",
            transitionDelay: `${(atRest ? 0 : 110) + o * CELL_STEP_MS}ms`,
          }}
        />
      ))}
      <span
        className={cn("absolute inset-0 grid place-items-center transition-opacity duration-0", visibleClass)}
        style={{ transitionDelay: atRest ? "60ms" : "300ms" }}
      >
        {icon}
      </span>
    </span>
  );
}

// Sweep overlay: a grid of cells (a quarter of the box height) that each flash once, column by column left to right
// with a little jitter. Re-keyed on every enter/leave so the wave replays.
const SWEEP_COLS = 32;
const JITTER = [0, 3, 1, 4, 2];

function PixelSweep({ className }: { className: string }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      <span className="grid grid-rows-4" style={{ gridTemplateColumns: `repeat(${SWEEP_COLS}, calc(var(--box) / 4))`, height: "100%" }}>
        {Array.from({ length: SWEEP_COLS * 4 }, (_, i) => {
          const col = Math.floor(i / 4);
          return (
            <span
              key={i}
              className={cn("animate-pixel-flash opacity-0", className)}
              style={{ gridColumn: col + 1, gridRow: (i % 4) + 1, animationDelay: `${col * 14 + JITTER[(i * 7) % 5] * 22}ms` }}
            />
          );
        })}
      </span>
    </span>
  );
}

type Props = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  tone?: keyof typeof tones;
  size?: keyof typeof sizes;
  /** Arrow by default; pass `false` for a plain label button with no arrow box. */
  icon?: React.ReactNode | false;
};

export function ButtonLink({ tone = "cobalt", size = "md", icon, className, children, onPointerEnter, onPointerLeave, onFocus, onBlur, ...props }: Props) {
  const t = tones[tone];
  const [wave, setWave] = useState(0);
  const replay = () => setWave((w) => w + 1);
  const glyph = icon ?? <ArrowRight className="size-4" aria-hidden />;
  const withBox = icon !== false;
  return (
    <a
      className={cn(
        "group relative inline-flex h-(--box) shrink-0 select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current",
        sizes[size],
        className,
      )}
      onPointerEnter={(e) => (replay(), onPointerEnter?.(e))}
      onPointerLeave={(e) => (replay(), onPointerLeave?.(e))}
      onFocus={(e) => (replay(), onFocus?.(e))}
      onBlur={(e) => (replay(), onBlur?.(e))}
      {...props}
    >
      {withBox && <PixelBox side="start" className={t.box} icon={glyph} />}
      <span
        className={cn(
          "inline-flex h-full items-center gap-2.5 px-6 font-display text-[15px] font-semibold uppercase tracking-[0.2em]",
          withBox &&
            "ml-[calc(var(--box)+2px)] transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:-translate-x-[calc(var(--box)+2px)] group-focus-visible:-translate-x-[calc(var(--box)+2px)]",
          t.label,
        )}
      >
        {children}
      </span>
      {withBox && <PixelBox side="end" className={t.box} icon={glyph} />}
      {wave > 0 && <PixelSweep key={wave} className={t.pixel} />}
    </a>
  );
}
