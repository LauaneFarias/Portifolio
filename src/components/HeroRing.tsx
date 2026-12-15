"use client";

import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useEffect, useRef, useState } from "react";
import { useIntroDone } from "@/components/Intro";
import { heroLoop, poster, works, type Work } from "@/lib/work";

// Hero gallery after the reference tunnel: a small dark "screen" of thumbnails at the vanishing point, flanked by two
// walls of film stills that grow and turn side-on toward the screen edges. The walls stream outward without stopping and
// fresh films slide in from beside the centre. Layout is computed per lane (u = 0 beside the centre screen,
// rising toward the edges), in Figma pixels scaled by --k.
const LANES = 7; // stills per wall, one waiting hidden behind the centre screen
const SPEED = 0.55; // lanes per second, always moving
const INTRO_SPEED = 6; // rush on arrival, easing down to SPEED
const THUMB_EVERY = 2.5; // lanes travelled between centre thumbnail changes
const H0 = 112; // still height beside the centre
const GROWTH = 1.46; // height ratio from one lane to the next
const ASPECT = 0.78; // still width / height
const FACE = 118; // visible width of a turned still
const GAP = 8;
const SCREEN = { w: 250, h: 84 };
const PERSPECTIVE = 1800; // per still: keeps the near edge only modestly taller than the inner one

const k = (n: number) => `calc(var(--k) * ${n})`;

const heightAt = (u: number) => H0 * Math.pow(GROWTH, u);
const faceAt = (u: number) => Math.min(heightAt(u) * ASPECT, FACE);
// Inner edge of the still at lane u: stills sit edge to edge, so integrate their visible widths
function innerEdge(u: number) {
  let x = SCREEN.w / 2 + GAP;
  const n = 12;
  for (let i = 0; i < n; i++) x += (faceAt((u * (i + 0.5)) / n) + GAP) * (u / n);
  return x;
}

const slots = Array.from({ length: LANES * 2 }, (_, i) => ({ side: i % 2 ? 1 : -1, lane: Math.floor(i / 2) }));
const filmAt = (n: number) => works[((n % works.length) + works.length) % works.length];
const HOVER_SPEED = 0.08; // drift slows almost to a stop while a film is under the cursor

// Muted project loop, shown in its original colour. Plays as soon as it has a source.
function Clip({ work, className }: { work?: Work; className?: string }) {
  const start = (el: HTMLVideoElement | null) => {
    if (!el) return;
    el.muted = true;
    el.play().catch(() => {});
  };
  return (
    <>
      <video
        ref={start}
        src={work ? heroLoop(work) : undefined}
        poster={work ? poster(work) : undefined}
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        className={`size-full object-cover ${className ?? ""}`}
      />
    </>
  );
}

export function HeroRing({ onPlay }: { onPlay: (w: Work, el: HTMLElement) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const cursorLabel = useRef<HTMLSpanElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const films = useRef<Work[]>([]);
  const hovering = useRef(false);
  const reduce = useReducedMotion();
  const ready = useIntroDone();
  const [swap, setSwap] = useState(0);
  const [cursorVisible, setCursor] = useState(false);
  useEffect(() => {
    if (root.current) gsap.to(root.current, { opacity: ready || reduce ? 1 : 0, duration: reduce ? 0 : 1, ease: "power2.out", overwrite: true });
  }, [ready, reduce]);
  useEffect(() => {
    if (!cursorRef.current || !cursorLabel.current) return;
    gsap.to(cursorRef.current, { autoAlpha: cursorVisible ? 1 : 0, duration: .2, overwrite: true });
    gsap.to(cursorLabel.current, { scale: cursorVisible ? 1 : .5, duration: .3, ease: "power2.out", overwrite: true });
  }, [cursorVisible]);

  useEffect(() => {
    const place = (travel: number) => {
      slots.forEach(({ side, lane }, i) => {
        const el = cards.current[i];
        if (!el) return;
        const pos = lane + travel;
        const cycle = Math.floor(pos / LANES);
        const u = (pos % LANES) - 1; // -1 = hidden behind the centre screen
        const h = heightAt(u);
        const w = h * ASPECT;
        const turn = w > FACE ? (Math.acos(FACE / w) * 180) / Math.PI : 0;
        const x = innerEdge(Math.max(0, u));
        // Inner edge stays put; the outer edge swings toward the viewer
        el.style.width = k(w);
        el.style.height = k(h);
        el.style.top = k(-h / 2);
        el.style.left = side < 0 ? k(-x - w) : k(x);
        el.style.transformOrigin = side < 0 ? "100% 50%" : "0% 50%";
        el.style.transform = `perspective(${k(PERSPECTIVE)}) rotateY(${side < 0 ? turn : -turn}deg)`;
        el.style.opacity = String(Math.min(1, Math.max(0, u + 1)));
        el.style.zIndex = String(Math.round((u + 1) * 10));
        el.style.pointerEvents = u > 0 ? "auto" : "none";
        // Each time a still wraps back behind the centre it picks up a new film
        const film = filmAt((cycle * LANES + lane) * 2 + (side > 0 ? 1 : 0));
        if (films.current[i] !== film) {
          films.current[i] = film;
          const video = el.querySelector("video");
          if (video) {
            video.poster = poster(film);
            video.src = heroLoop(film);
            video.play().catch(() => {});
          }
        }
      });
    };

    let travel = 0;
    place(travel);
    if (reduce || !ready) return;

    // Continuous stream: a quick rush on arrival easing down to a steady drift that never stops (it only slows
    // right down while a film is hovered, so it can be clicked). The centre thumbnails change every THUMB_EVERY lanes.
    let speed = INTRO_SPEED;
    let last = performance.now();
    let inView = false;
    let tickerActive = false;
    const tick = (_time: number, deltaTime: number) => {
      const dt = Math.min(0.05, deltaTime / 1000);
      last = performance.now();
      speed += ((hovering.current ? HOVER_SPEED : SPEED) - speed) * Math.min(1, dt * 1.2);
      travel += speed * dt;
      place(travel);
      const nextSwap = Math.floor(travel / THUMB_EVERY);
      setSwap(current => current === nextSwap ? current : nextSwap);
    };
    const syncTicker = () => {
      const shouldRun = inView && !document.hidden;
      if (shouldRun && !tickerActive) { tickerActive = true; last = performance.now(); gsap.ticker.add(tick); }
      else if (!shouldRun && tickerActive) { tickerActive = false; gsap.ticker.remove(tick); }
    };
    // Only run while the hero is on screen
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncTicker();
    });
    if (root.current) io.observe(root.current);
    // Browsers pause muted loops in background tabs; restart them when the page is shown again
    const resume = () => {
      syncTicker();
      if (document.hidden) return;
      root.current?.querySelectorAll("video").forEach((v) => v.paused && v.play().catch(() => {}));
    };
    document.addEventListener("visibilitychange", resume);
    return () => {
      io.disconnect();
      if (tickerActive) gsap.ticker.remove(tick);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [reduce, ready]);

  // Play cursor: replaces the pointer over any film and follows it
  const track = (e: React.PointerEvent) => {
    const r = root.current?.getBoundingClientRect();
    if (!r) return;
    gsap.to(cursorRef.current, { x: e.clientX - r.left, y: e.clientY - r.top, duration: .12, ease: "power3.out", overwrite: true });
  };
  const hover = (on: boolean) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    hovering.current = on;
    setCursor(on);
    if (on) {
      track(e);
    }
  };
  const film = {
    className: "group absolute cursor-pointer overflow-hidden bg-navy [@media(hover:hover)]:cursor-none",
    onPointerEnter: hover(true),
    onPointerLeave: hover(false),
    onPointerMove: track,
  };

  return (
    <div
      ref={root}
      aria-hidden
      className="pointer-events-none absolute inset-0 [--k:max(var(--u),0.5px)] opacity-0"
    >
      <div className="absolute left-1/2 top-[48%] size-0">
        {/* Centre screen: three films side by side that change as the walls move on */}
        <div
          className="pointer-events-auto absolute z-[100] flex gap-[calc(var(--k)*6)]"
          style={{ width: k(SCREEN.w), height: k(SCREEN.h), left: k(-SCREEN.w / 2), top: k(-SCREEN.h / 2) }}
        >
          {[0, 1, 2].map((i) => {
            const w = filmAt(swap * 3 + i + 5);
            return (
              <div key={`${swap}-${i}`} {...film} className={`${film.className} animate-fade-in relative! h-full min-w-0 flex-1 rounded-[calc(var(--k)*3)]`} onClick={(e) => onPlay(w, e.currentTarget)}>
                <Clip work={w} />
              </div>
            );
          })}
        </div>

        {slots.map((_, i) => (
          <div
            key={i}
            ref={(el) => {
              cards.current[i] = el;
            }}
            {...film}
            className={`${film.className} rounded-[calc(var(--k)*4)]`}
            onClick={(e) => films.current[i] && onPlay(films.current[i], e.currentTarget)}
          >
            <Clip />
          </div>
        ))}
      </div>

      <div ref={cursorRef} className="pointer-events-none absolute left-0 top-0 z-[200] opacity-0">
        <span ref={cursorLabel}
          className="flex -translate-x-1/2 -translate-y-1/2 scale-50 items-center justify-center gap-2 rounded-full bg-bone font-display font-semibold uppercase tracking-[0.2em] text-cobalt shadow-[0_10px_40px_-10px_rgb(2_17_66/0.6)]"
          style={{ width: `max(84px, ${k(110)})`, height: `max(84px, ${k(110)})`, fontSize: `max(13px, ${k(16)})` }}
        >
          <svg viewBox="0 0 10 12" className="size-[0.7em] fill-current">
            <path d="M0 0l10 6-10 6z" />
          </svg>
          Play
        </span>
      </div>
    </div>
  );
}
