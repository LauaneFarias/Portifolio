"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { poster, works } from "@/lib/work";

// Image trail after Osmo's "image trail following cursor": film stills pop in under the cursor as it moves and fade
// away behind it. For a smoother feel the trail follows an eased copy of the cursor (so fast flicks become a curve),
// stills spawn closer together, grow in softly and drift on in the direction of travel as they fade. The trail
// clears itself once the cursor rests. With no mouse (touch screens, or a resting cursor) a slow autopilot draws the
// trail so the hero is never empty. Stills show in full colour, kept small.
const POOL = 16;
const TRAIL = 12;
const STOP_MS = 500;
const SPAWN_STEP = 1 / 26; // of the viewport width
const FOLLOW = 10; // easing rate toward the cursor (higher = tighter)
const DRIFT = 40; // px a fading still keeps travelling
const IDLE_MS = 2200; // autopilot takes over after this long without mouse movement
const PILOT_STOP_MS = 900; // autopilot stills linger a little longer so its trail reads


export function HeroTrail() {
  const root = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const el = root.current;
    const area = el?.parentElement;
    if (!el || !area || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let next = 0;
    let film = 0;
    let z = 1;
    const live: { item: HTMLDivElement; at: number; dx: number; dy: number }[] = [];
    let last: { x: number; y: number } | null = null;
    let target: { x: number; y: number } | null = null;
    let eased: { x: number; y: number } | null = null;
    let lastMouse = -Infinity;
    const piloting = () => performance.now() - lastMouse > IDLE_MS;

    // Fade out while drifting on along the direction the trail was travelling
    const fade = ({ item, dx, dy }: (typeof live)[number]) => gsap.to(item, {
      autoAlpha: 0, x: dx * DRIFT, y: dy * DRIFT, scale: .3, duration: 1.1, ease: "expo.out", overwrite: true,
    });
    const spawn = (x: number, y: number, dx: number, dy: number) => {
      const item = items.current[next % POOL];
      next += 1;
      if (!item) return;
      const img = item.querySelector("img");
      if (img) img.src = poster(works[film++ % works.length]);
      gsap.killTweensOf(item);
      item.style.left = `${x}px`;
      item.style.top = `${y}px`;
      item.style.zIndex = String(z++);
      gsap.fromTo(item, { autoAlpha: 0, xPercent: -50, yPercent: -50, x: 0, y: 0, scale: .6 }, { autoAlpha: 1, xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 1, duration: .45, ease: "expo.out", overwrite: true });
      live.push({ item, at: performance.now(), dx, dy });
      if (live.length > TRAIL) fade(live.shift()!);
    };
    const step = (x: number, y: number) => {
      if (!last) last = { x, y };
      const d = Math.hypot(x - last.x, y - last.y);
      if (d > window.innerWidth * SPAWN_STEP) {
        spawn(x, y, (x - last.x) / d, (y - last.y) / d);
        last = { x, y };
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      lastMouse = performance.now();
      const r = el.getBoundingClientRect();
      target = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (!eased) eased = { ...target };
    };
    // Resting cursor: clear the trail from the oldest still
    const sweep = window.setInterval(() => {
      const now = performance.now();
      const stop = piloting() ? PILOT_STOP_MS : STOP_MS;
      while (live.length && now - live[0].at > stop) fade(live.shift()!);
    }, 80);

    // Each frame: autopilot moves the target along a looping path when the mouse rests; the eased point chases the
    // target and drops stills along its (now smooth) path.
    let visible = true;
    const tick = (t: number, deltaTime: number) => {
      const dt = Math.min(0.05, deltaTime / 1000);
      const now = t * 1000;
      if (visible) {
        if (piloting()) {
          const s = now / 1000;
          target = { x: el.clientWidth * (0.5 + 0.34 * Math.sin(s * 1.1)), y: el.clientHeight * (0.5 + 0.24 * Math.sin(s * 1.7 + 1)) };
          if (!eased) eased = { ...target };
        }
        if (target && eased) {
          const k = 1 - Math.exp(-dt * FOLLOW);
          eased = { x: eased.x + (target.x - eased.x) * k, y: eased.y + (target.y - eased.y) * k };
          step(eased.x, eased.y);
        }
      }
    };
    gsap.ticker.add(tick);

    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(area);
    area.addEventListener("pointermove", onMove);
    return () => {
      io.disconnect();
      gsap.ticker.remove(tick);
      window.clearInterval(sweep);
      area.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: POOL }, (_, i) => (
        <div
          key={i}
          ref={(n) => {
            items.current[i] = n;
          }}
          className="absolute overflow-hidden rounded-[4px] bg-navy opacity-0 will-change-[transform,opacity]"
          style={{ width: "max(96px, calc(var(--u) * 150))", height: "max(128px, calc(var(--u) * 200))" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" decoding="async" className="size-full object-cover" />
        </div>
      ))}
    </div>
  );
}
