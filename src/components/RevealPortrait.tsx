"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import styles from "./RevealPortrait.module.css";

/**
 * Paint-style reveal: the pointer lays down soft brush strokes on an offscreen mask that slowly
 * evaporates, and the second portrait is drawn through that mask. Brush size follows pointer speed.
 * Everything runs on a canvas outside React state, so the page never re-renders while painting.
 */
export function RevealPortrait({ base, reveal }: { base: string; reveal: string; noise?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    const view = canvas.current;
    if (!el || !view || !window.matchMedia("(hover: hover)").matches) return;
    const ctx = view.getContext("2d");
    const mask = document.createElement("canvas");
    const mctx = mask.getContext("2d");
    if (!ctx || !mctx) return;

    const img = new window.Image();
    img.decoding = "async";
    img.src = reveal;

    let w = 1, h = 1, dpr = 1;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, el.clientWidth);
      h = Math.max(1, el.clientHeight);
      for (const c of [view, mask]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);

    const pointer = { x: 0, y: 0, inside: false };
    const brush = { x: 0, y: 0, r: 0, started: false };
    let raf: number | null = null;
    let ink = 0; // how much paint is left on the mask; lets the loop stop when it has faded out

    const stamp = (x: number, y: number, r: number) => {
      const g = mctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(.55, "rgba(0,0,0,.85)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.arc(x, y, r, 0, Math.PI * 2);
      mctx.fill();
    };

    const frame = () => {
      raf = null;
      // Evaporate older strokes a little each frame.
      mctx.globalCompositeOperation = "destination-out";
      mctx.fillStyle = "rgba(0,0,0,.045)";
      mctx.fillRect(0, 0, w, h);
      mctx.globalCompositeOperation = "source-over";
      ink *= .955;

      if (pointer.inside) {
        if (!brush.started) { brush.x = pointer.x; brush.y = pointer.y; brush.started = true; }
        const px = brush.x, py = brush.y;
        brush.x += (pointer.x - brush.x) * .28;
        brush.y += (pointer.y - brush.y) * .28;
        const speed = Math.hypot(brush.x - px, brush.y - py);
        const base = Math.min(150, Math.max(70, w * .2));
        const target = base * (1 + Math.min(.6, speed / 40));
        brush.r += (target - brush.r) * .18;
        // Fill the gap between frames with stamps so fast moves leave a continuous stroke.
        const steps = Math.max(1, Math.ceil(speed / (brush.r * .25)));
        for (let i = 1; i <= steps; i++) stamp(px + (brush.x - px) * i / steps, py + (brush.y - py) * i / steps, brush.r);
        ink = 1;
      } else {
        brush.started = false;
        brush.r *= .85;
      }

      ctx.clearRect(0, 0, w, h);
      if (img.complete && img.naturalWidth) {
        const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
        ctx.globalCompositeOperation = "source-over";
        ctx.drawImage(img, (w - dw) / 2, h - dh, dw, dh);
        ctx.globalCompositeOperation = "destination-in";
        ctx.drawImage(mask, 0, 0, w, h);
        ctx.globalCompositeOperation = "source-over";
      }

      if (pointer.inside || ink > .01) raf = requestAnimationFrame(frame);
      else { mctx.clearRect(0, 0, w, h); ctx.clearRect(0, 0, w, h); }
    };
    const kick = () => { if (raf === null) raf = requestAnimationFrame(frame); };

    // Window listener so cards or text layered over the portrait don't block the brush.
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = el.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      pointer.inside = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= box.width && pointer.y <= box.height;
      if (pointer.inside) kick();
    };
    const leave = () => { pointer.inside = false; kick(); };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", leave, { passive: true });
    window.addEventListener("blur", leave);
    document.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", leave);
      window.removeEventListener("blur", leave);
      document.removeEventListener("pointerleave", leave);
      observer.disconnect();
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, [reveal]);

  return <div ref={root} className={styles.root}>
    <Image src={base} alt="" fill sizes="(min-width: 768px) 48vw, 90vw" className={styles.img} />
    <canvas ref={canvas} aria-hidden className={styles.reveal} />
  </div>;
}
