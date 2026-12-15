"use client";

import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useEffect, useRef, useState } from "react";
import { poster, works } from "@/lib/work";

// Distance the pointer travels before the card swaps to the next project.
const SWAP_EVERY_PX = 140;

/** A project card that trails the cursor behind the hero wordmark, cycling through the work GIFs as it moves. Mouse only. */
export function HeroMedia() {
  const ref = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host || reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let travelled = 0;
    let last: { x: number; y: number } | null = null;
    const moveX = gsap.quickTo(card.current, "x", { duration: .28, ease: "power3.out" });
    const moveY = gsap.quickTo(card.current, "y", { duration: .28, ease: "power3.out" });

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
        gsap.set(card.current, { x: px, y: py });
      } else {
        travelled += Math.hypot(px - last.x, py - last.y);
        if (travelled > SWAP_EVERY_PX) {
          travelled = 0;
          setIndex((i) => (i + 1) % works.length);
        }
      }
      last = { x: px, y: py };
      moveX(px);
      moveY(py);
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
  }, [reduce]);

  useEffect(() => {
    if (!card.current) return;
    gsap.to(card.current, { autoAlpha: active ? 1 : 0, scale: active ? 1 : .4, duration: reduce ? 0 : .24, ease: active ? "back.out(1.6)" : "power2.in", overwrite: true });
  }, [active, index, reduce]);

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
      <div ref={card} className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 overflow-hidden bg-navy opacity-0 shadow-[0_24px_60px_-20px_rgb(2_17_66/0.5)]" style={{ width: "clamp(180px, 20vw, 320px)", aspectRatio: "3 / 2" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={poster(work)} alt="" className="absolute inset-0 size-full object-cover" />
      </div>
    </div>
  );
}
