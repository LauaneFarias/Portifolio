"use client";

import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { poster, works } from "@/lib/work";

// Distance the pointer travels before the card swaps to the next project.
const SWAP_EVERY_PX = 140;

/** A project card that trails the cursor behind the hero wordmark, cycling through the work GIFs as it moves. Mouse only. */
export function HeroMedia() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 28, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 260, damping: 28, mass: 0.6 });

  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host || reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let travelled = 0;
    let last: { x: number; y: number } | null = null;

    const move = (e: PointerEvent) => {
      // Step aside over buttons and links so they stay readable.
      if (e.target instanceof Element && e.target.closest("a, button")) {
        last = null;
        setActive(false);
        return;
      }
      const r = host.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      if (!last) {
        sx.jump(px);
        sy.jump(py);
      } else {
        travelled += Math.hypot(px - last.x, py - last.y);
        if (travelled > SWAP_EVERY_PX) {
          travelled = 0;
          setIndex((i) => (i + 1) % works.length);
        }
      }
      last = { x: px, y: py };
      x.set(px);
      y.set(py);
      setActive(true);
    };
    const leave = () => {
      last = null;
      setActive(false);
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, [reduce, x, y, sx, sy]);

  const work = works[index];

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 z-0">
      {/* Preload every poster frame so swaps are instant */}
      <div className="hidden">
        {works.map((w) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={w.slug} src={poster(w)} alt="" loading="eager" />
        ))}
      </div>
      <motion.div className="absolute left-0 top-0" style={{ x: sx, y: sy }}>
        <AnimatePresence>
          {active && (
            <motion.div
              key="card"
              className="relative -translate-x-1/2 -translate-y-1/2 overflow-hidden bg-navy shadow-[0_24px_60px_-20px_rgb(2_17_66/0.5)]"
              style={{ width: "clamp(180px, 20vw, 320px)", aspectRatio: "3 / 2" }}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={poster(work)} alt="" className="absolute inset-0 size-full object-cover" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
