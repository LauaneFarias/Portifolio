"use client";

import { useEffect, useState } from "react";
import { goTo } from "@/components/Nav";
import { useSectionTone } from "@/hooks/useSectionTone";
import { cn } from "@/lib/utils";

const chapters = [
  { id: "about", label: "About" },
  { id: "numbers", label: "Numbers" },
  { id: "journey", label: "Journey" },
  { id: "services", label: "What I do" },
  { id: "work", label: "Work" },
  { id: "contact", label: "Contact" },
];

// Point the rail samples for the tone underneath: its own spot near the right edge.
const railPoint = (): [number, number] => [window.innerWidth - 24, window.innerHeight / 2];

/** Numbered chapter rail on the right edge (desktop only). A line fills as you move through the chapters; the current
 *  one shows its number and name. Hidden on the hero. Each mark jumps to its chapter. */
export function ChapterRail() {
  const dark = useSectionTone(railPoint) === "dark";
  const [active, setActive] = useState(-1);
  const [fill, setFill] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const mid = window.innerHeight / 2;
      const tops = chapters.map(({ id }) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity);
      let current = -1;
      tops.forEach((t, i) => t <= mid && (current = i));
      setActive(current);
      // Fill: whole chapters passed plus the fraction of the current one.
      if (current < 0) return setFill(0);
      const el = document.getElementById(chapters[current].id);
      const frac = el ? Math.min(1, Math.max(0, (mid - el.getBoundingClientRect().top) / el.offsetHeight)) : 0;
      setFill((current + frac) / chapters.length);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <nav
      aria-label="Chapters"
      className={cn(
        "fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 transition-[opacity,color] duration-500 md:block",
        dark ? "text-bone" : "text-cobalt",
        active < 0 && "pointer-events-none opacity-0",
      )}
    >
      {/* Track and fill */}
      <span aria-hidden className="absolute right-0 top-0 h-full w-px bg-current opacity-20" />
      <span aria-hidden className="absolute right-0 top-0 w-px bg-current transition-[height] duration-300 ease-out" style={{ height: `${fill * 100}%` }} />

      <ol className="flex flex-col">
        {chapters.map((c, i) => {
          const on = i === active;
          return (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                onClick={goTo(`#${c.id}`)}
                aria-current={on ? "step" : undefined}
                className="group relative flex h-12 items-center justify-end gap-3 pr-4 font-mono text-[10px] uppercase tracking-[0.25em] focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span className={cn("transition-opacity duration-300", on ? "opacity-60" : "opacity-0 group-hover:opacity-60 group-focus-visible:opacity-60")}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className={cn("font-bold transition-opacity duration-300", on ? "opacity-100" : "sr-only group-hover:not-sr-only group-hover:opacity-80 group-focus-visible:not-sr-only")}>
                  {c.label}
                </span>
                {/* Tick, or the dot for the current chapter */}
                <span
                  aria-hidden
                  className={cn(
                    "absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 bg-current transition-all duration-300",
                    on ? "size-2 rounded-full" : "h-px w-2.5 opacity-40",
                  )}
                />
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
