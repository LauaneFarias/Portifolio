"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cancelFrame, frame } from "framer-motion";
import { useIntroDone } from "@/components/Intro";
import styles from "./HeroSphere.module.css";
import { heroLoop, poster, works, type Work } from "@/lib/work";

/** Camera-facing tiles orbit in depth, along a fixed diagonal axis. */
export function HeroSphere({ onPlay }: { onPlay: (w: Work, el: HTMLElement) => void }) {
  const ready = useIntroDone();
  const [travel, setTravel] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    const update = () => setTravel(query.matches);
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const root = useRef<HTMLDivElement>(null);
  const phase = useRef(0);
  const cursorLabel = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const label = document.createElement("div");
    label.className = styles.caseLabel;
    label.textContent = "[ OPEN THE CASE ]";
    label.dataset.label = "[ OPEN THE CASE ]";
    label.setAttribute("aria-hidden", "true");
    document.body.appendChild(label);
    cursorLabel.current = label;
    const hide = () => { label.dataset.visible = "false"; };
    window.addEventListener("scroll", hide, true);
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("blur", hide);
      label.remove();
      cursorLabel.current = null;
    };
  }, []);

  const moveCursor = (e: React.PointerEvent<HTMLButtonElement>) => {
    const label = cursorLabel.current;
    if (!label || e.pointerType !== "mouse") return;
    label.style.transform = `translate(${Math.max(8, Math.min(e.clientX + 16, window.innerWidth - label.offsetWidth - 8))}px, ${Math.max(8, Math.min(e.clientY + 16, window.innerHeight - label.offsetHeight - 8))}px)`;
    label.dataset.visible = "true";
  };
  const hideCursor = () => { if (cursorLabel.current) cursorLabel.current.dataset.visible = "false"; };

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const cards = [...el.querySelectorAll<HTMLElement>("[data-carousel-card]")];
    const videos = [...el.querySelectorAll("video")];
    const docks = cards.map(card => document.querySelector<HTMLElement>(`[data-project-dock="${card.dataset.project}"]`));
    const workSection = document.getElementById("work");
    const clamp = (value: number) => Math.max(0, Math.min(1, value));
    const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = el.clientWidth;
    let height = el.clientHeight;
    let inView = true;
    let focused = false;
    let previousScroll = window.scrollY;
    let baseWidth = Math.min(280, Math.max(125, width * .205));
    cards.forEach(card => { card.style.width = `${baseWidth}px`; });
    let last = 0;
    let dirty = true;
    const playing = videos.map(() => false);
    const axis = -22 * Math.PI / 180;
    const render = () => {
      const scroll = window.scrollY;
      const viewport = window.innerHeight;
      const depart = travel ? smooth(scroll / (viewport * .8)) : 0;
      const rootRect = el.getBoundingClientRect();
      const workTop = workSection?.getBoundingClientRect().top ?? Infinity;
      const workEntrance = travel ? smooth((viewport - workTop) / (viewport * .7)) : 0;
      // Finish gathering on the right before the first Work video enters.
      const stack = travel ? smooth((viewport * 1.7 - workTop) / (viewport * .7)) : 0;
      const dockRects = docks.map(target => target?.getBoundingClientRect());
      const dockProgress = dockRects.map(rect => rect ? smooth((viewport * 1.2 - rect.top) / (viewport * .65)) : 0);
      const firstRemaining = Math.max(0, dockProgress.findIndex(progress => progress < 1));
      cards.forEach((card, i) => {
        const angle = i / cards.length * Math.PI * 2 + phase.current;
        const depth = (Math.cos(angle) + 1) / 2;
        const size = Math.min(280, Math.max(125, width * .205));
        const scale = .42 + depth * .58;
        const orbitOffset = Math.sin(angle) * Math.min(width * .43, height * .8);
        const offset = Math.cos(angle) * height * .075;
        const x = orbitOffset * Math.cos(axis) - offset * Math.sin(axis);
        const y = orbitOffset * Math.sin(axis) + offset * Math.cos(axis);
        let drawX = x;
        let drawY = y;
        let drawWidth = size * scale;
        let opacity = .65 + depth * .35;
        let blurAmount = reduce.matches ? 0 : Math.pow(1 - depth, 1.4) * 7;
        let docked = false;
        let rotation = 0;
        let docking = 0;
        if (travel) {
          // Gather the orbit into a small hand of cards that unfolds into Work.
          const fan = i - (cards.length - 1) / 2;
          drawX = mix(x, fan * 27, depart);
          drawY = mix(y, viewport * .88 - rootRect.top - height / 2 + Math.abs(fan) * 3, depart);
          drawWidth = mix(size * scale, Math.min(154, width * .12), depart);
          rotation = fan * 3 * depart;
          const stackDepth = Math.min(6, Math.max(0, i - firstRemaining));
          const stackWidth = Math.min(154, width * .12);
          const stackX = width / 2 - stackWidth / 2 - Math.max(24, width * .035);
          drawX = mix(drawX, stackX - stackDepth * 3, stack);
          drawY = mix(drawY, viewport * .88 - rootRect.top - height / 2 - stackDepth * 5, stack);
          drawWidth = mix(drawWidth, stackWidth - stackDepth * 2, stack);
          rotation = mix(rotation, stackDepth * -.6, stack);
          opacity = mix(opacity, 1, depart);
          blurAmount = mix(blurAmount, 0, depart);
          const target = docks[i];
          if (!target) {
            opacity *= 1 - workEntrance;
            drawY += workEntrance * 60;
            rotation *= 1 - workEntrance;
            docked = workEntrance >= 1;
          }
          if (target) {
            const rect = dockRects[i]!;
            const dock = dockProgress[i];
            docking = dock;
            rotation *= 1 - dock;
            drawX = mix(drawX, rect.left + rect.width / 2 - (rootRect.left + width / 2), dock);
            drawY = mix(drawY, rect.top + rect.height / 2 - (rootRect.top + height / 2), dock);
            drawWidth = mix(drawWidth, rect.width, dock);
            opacity = mix(opacity, 1, dock);
            docked = dock >= 1;
            target.style.opacity = dock > 0 && !docked ? "0" : "";
            // Fade through the final few pixels to avoid a hard media-frame handoff.
            if (dock > .94) {
              target.style.opacity = String((dock - .94) / .06);
              opacity *= (1 - dock) / .06;
            }
          }
        }
        card.style.transform = `translate(-50%, -50%) translate3d(${drawX}px, ${drawY}px, 0) rotate(${rotation}deg) scale(${drawWidth / baseWidth})`;
        card.style.boxShadow = `0 ${depart * (1 - docking) * 8}px ${depart * (1 - docking) * 24}px rgba(0, 10, 45, ${depart * (1 - docking) * .2})`;
        card.style.zIndex = travel && depart > .5 ? String(docking > 0 && !docked ? 100 : 80 - i) : String(depth > .52 ? 40 + Math.round(depth * 20) : 10 + Math.round(depth * 10));
        card.style.filter = `blur(${blurAmount}px)`;
        card.style.opacity = String(docked ? 0 : opacity);
        card.style.pointerEvents = travel && depart > .1 ? "none" : "auto";
        card.tabIndex = travel && depart > .1 ? -1 : 0;
        const video = videos[i];
        const shouldPlay = !docked && inView && !document.hidden && !reduce.matches && ready;
        if (video && playing[i] !== shouldPlay) {
          playing[i] = shouldPlay;
          if (shouldPlay) video.play().catch(() => {});
          else video.pause();
        }

      });
    };
    const tick = ({ timestamp: time }: { timestamp: number }) => {
      // Read after Motion has applied the destination videos’ transforms.
      if (window.scrollY !== previousScroll) { dirty = true; previousScroll = window.scrollY; }
      const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
      last = time;
      if (inView && !document.hidden && ready) {
        const orbiting = !reduce.matches && !focused && (!travel || window.scrollY < height * .2);
        if (orbiting) phase.current += dt * 0.32;
        // Layout reads and style writes are needed only while something moves.
        if (orbiting || dirty) { render(); dirty = false; }
      }

    };
    const sync = () => {
      dirty = true;
      if (!inView || document.hidden || reduce.matches) {
        videos.forEach((video, i) => { video.pause(); playing[i] = false; });
      }
    };
    const scroll = () => { dirty = true; };
    window.addEventListener("scroll", scroll, { passive: true });
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); });
    observer.observe(el);
    const resize = new ResizeObserver(() => {
      width = el.clientWidth; height = el.clientHeight;
      baseWidth = Math.min(280, Math.max(125, width * .205));
      cards.forEach(card => { card.style.width = `${baseWidth}px`; });
      dirty = true;
    });
    resize.observe(el);
    const focus = () => { focused = true; };
    const blur = (e: FocusEvent) => { if (!el.contains(e.relatedTarget as Node)) focused = false; };
    el.addEventListener("keydown", scroll);
    el.addEventListener("focusin", focus);
    el.addEventListener("focusout", blur);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    render();
    frame.postRender(tick, true);
    return () => {
      cancelFrame(tick); observer.disconnect(); resize.disconnect();
      window.removeEventListener("scroll", scroll);
      videos.forEach(video => video.pause());
      docks.forEach(target => { if (target) target.style.opacity = ""; });
      el.removeEventListener("keydown", scroll);
      el.removeEventListener("focusin", focus);
      el.removeEventListener("focusout", blur);
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
    };
  }, [travel, ready]);

  const content = (
    <>
      <div ref={root} role="region" aria-roledescription="carousel" aria-label="Selected projects"
        className={`${travel ? "fixed z-40 pointer-events-none" : "absolute"} inset-x-0 top-[8%] h-[84%] touch-pan-y select-none`}
        style={{ visibility: ready ? "visible" : "hidden" }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault(); phase.current += e.key === "ArrowLeft" ? -1 : 1;
          }
        }}>
        {works.filter(work => work.slug !== "cartier").slice(0, 8).map((work) => (
          <button key={work.slug} data-carousel-card data-project={work.slug} type="button"
            aria-label={`Open ${work.client}: ${work.tag}`}
            onPointerEnter={moveCursor}
            onPointerMove={moveCursor}
            onPointerLeave={hideCursor}
            onPointerCancel={hideCursor}
            onClick={(e) => { hideCursor(); onPlay(work, e.currentTarget); }}
            className="absolute left-1/2 top-1/2 aspect-video cursor-pointer overflow-hidden rounded-sm bg-navy focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-cobalt"
            style={{ opacity: 0 }}>
            <img src={poster(work)} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full object-cover" />
            <video onLoadedData={event => { event.currentTarget.style.opacity = "1"; }} onError={event => { event.currentTarget.style.opacity = "0"; }} style={{ opacity: 0 }} src={heroLoop(work)} poster={poster(work)} muted loop playsInline preload="metadata" draggable={false} className="pointer-events-none absolute inset-0 size-full object-cover" />
          </button>
        ))}
      </div>

    </>
  );
  return travel ? createPortal(content, document.body) : content;
}
