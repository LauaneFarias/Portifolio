"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { attachGridMotion } from "./gridMotion";

/** Subtle structural grid, with crosses at the internal intersections. */
export function GridLines({ cols = 4, rows = 3, absolute = false, color }: { cols?: number; rows?: number; absolute?: boolean; color?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!reduced && root.current && window.matchMedia("(any-pointer: fine)").matches) {
      return attachGridMotion(root.current);
    }
  }, [reduced]);

  const columns = Array.from({ length: Math.max(0, cols - 1) }, (_, i) => (i + 1) * 100 / cols);
  const lines = Array.from({ length: Math.max(0, rows - 1) }, (_, i) => (i + 1) * 100 / rows);
  return (
    <div ref={root} aria-hidden="true" className={`grid-lines pointer-events-none ${absolute ? "absolute" : "fixed"} inset-0 select-none`} style={color ? { color } : undefined}>
      {columns.map(left => <span key={`v${left}`} className="grid-line absolute inset-y-0 w-px" style={{ left: `${left}%` }} />)}
      {lines.map(top => <span key={`h${top}`} className="grid-line absolute inset-x-0 h-px" style={{ top: `${top}%` }} />)}
      {columns.flatMap(left => lines.map(top => (
        <span key={`${left}-${top}`} className="grid-cross absolute size-[7px] -translate-x-1/2 -translate-y-1/2" style={{ left: `${left}%`, top: `${top}%` }}>
          <span className="absolute left-1/2 top-0 h-full w-px bg-current" />
          <span className="absolute left-0 top-1/2 h-px w-full bg-current" />
        </span>
      )))}
    </div>
  );
}
