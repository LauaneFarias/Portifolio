"use client";

import { useEffect, useRef, useState } from "react";
import { glyphVariation, wordmarkGlyphs } from "@/lib/wordmark";

function Glyphs() {
  return (
    <>
      {wordmarkGlyphs.map((g, i) => (
        // Vertical padding because the gradient fill only paints inside each letter's box.
        <span key={i} className={`text-gradient-ink inline-block py-[0.06em] ${g.className}`} style={{ transform: g.transform, ...glyphVariation(g) }}>
          {g.char}
        </span>
      ))}
    </>
  );
}

/** ODDCELO sized to exactly the container's width. A faint copy sits underneath; a spotlight reveals the full-strength
 *  letters around the cursor. With no cursor over the footer the light sweeps slowly on its own; touch devices and
 *  reduced-motion visitors see the whole word lit. */
export function SpotlightWordmark({ className }: { className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLParagraphElement>(null);
  const [fit, setFit] = useState<{ fontSize: number; shift: number } | null>(null);
  const [spotlight, setSpotlight] = useState(false);

  // Fit: measure the word's visible extent at 100px (including the italic O leaning past its box),
  // then scale it to span the full width and shift it so the lean starts exactly at the left edge.
  useEffect(() => {
    const el = wrap.current;
    const probe = measure.current;
    if (!el || !probe) return;
    const update = () => {
      const range = document.createRange();
      range.selectNodeContents(probe);
      const ink = range.getBoundingClientRect();
      const box = probe.getBoundingClientRect();
      const scale = el.clientWidth / ink.width;
      setFit({ fontSize: 100 * scale, shift: (box.left - ink.left) * scale });
    };
    document.fonts.ready.then(update);
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Spotlight: eased towards the cursor, or drifting side to side when the cursor is elsewhere.
  useEffect(() => {
    const el = wrap.current;
    const footer = el?.closest("footer");
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!el || !footer || !canHover || reduce) return;
    setSpotlight(true);

    let target: { x: number; y: number } | null = null;
    const pos = { x: el.clientWidth / 2, y: el.clientHeight / 2 };
    let frame = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const leave = () => (target = null);
    const tick = (t: number) => {
      const goal = target ?? { x: el.clientWidth * (0.5 + 0.38 * Math.sin(t / 1800)), y: el.clientHeight * 0.5 };
      pos.x += (goal.x - pos.x) * 0.12;
      pos.y += (goal.y - pos.y) * 0.12;
      el.style.setProperty("--sx", `${pos.x}px`);
      el.style.setProperty("--sy", `${pos.y}px`);
      frame = requestAnimationFrame(tick);
    };
    footer.addEventListener("pointermove", move);
    footer.addEventListener("pointerleave", leave);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      footer.removeEventListener("pointermove", move);
      footer.removeEventListener("pointerleave", leave);
    };
  }, []);

  const textClass = "whitespace-nowrap font-display uppercase leading-none tracking-[0.01em]";
  const sized = fit ? { fontSize: fit.fontSize, paddingLeft: fit.shift } : { fontSize: "29vw" };
  const mask = "radial-gradient(circle min(34vw, 420px) at var(--sx, 50%) var(--sy, 50%), #000 0%, #000 30%, transparent 75%)";

  return (
    <div ref={wrap} aria-hidden className={`relative w-full ${className ?? ""}`}>
      {/* Invisible probe used only to measure the word's natural width */}
      <p ref={measure} className={`pointer-events-none invisible absolute left-0 top-0 ${textClass}`} style={{ fontSize: 100 }}>
        <Glyphs />
      </p>
      <p className={`${textClass} ${spotlight ? "opacity-15" : ""}`} style={sized}>
        <Glyphs />
      </p>
      {spotlight && (
        <p className={`absolute inset-0 ${textClass}`} style={{ ...sized, maskImage: mask, WebkitMaskImage: mask }}>
          <Glyphs />
        </p>
      )}
    </div>
  );
}
