"use client";
import { curvedReveal } from "@/lib/curvedReveal";

import { WorkFlame } from "./WorkFlame";
import { GridLines } from "@/components/GridLines";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { cn, u } from "@/lib/utils";

// The large phrases use the display face at one clear bold weight, like the reference site.
type Word = { text: string; weight: string };
const W = (text: string): Word => ({ text, weight: "font-black" });

const services: Word[][] = [
  [W("Scripting"), W("Storyboard")],
  [W("AI"), W("Motion graphics")],
  [W("3D design"), W("&"), W("Animation")],
];
// Reveal only once the incoming curved panel has uncovered the service copy.
function Lines({ lines, title, revealed, center, compact }: { lines: Word[][]; title: string; revealed: boolean; center?: boolean; compact?: boolean }) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const filterId = useId().replace(/:/g, "");
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const displacements = useRef<(SVGFEDisplacementMapElement | null)[]>([]);
  useEffect(() => {
    const reset = () => rows.current.forEach((row, i) => {
      if (row) row.style.filter = "none";
      displacements.current[i]?.setAttribute("scale", "0");
    });
    if (reduce || !revealed) { reset(); return; }
    rows.current.forEach((row, i) => { if (row) row.style.filter = `url(#${filterId}-${i})`; });
    const progress = { value: 0 };
    const duration = 1100 + (lines.length - 1) * 160;
    const animation = gsap.to(progress, { value: 1, duration: duration / 1000, ease: "none", onUpdate: () => {
      const elapsed = progress.value * duration;
      displacements.current.forEach((map, i) => {
        const t = Math.max(0, Math.min(1, (elapsed - i * 160) / 1100));
        // Broad ripples stretch the letterforms, then decay to the original outlines.
        const strength = 42 * Math.pow(1 - t, 2) * (0.8 + 0.2 * Math.cos(t * Math.PI * 4));
        map?.setAttribute("scale", String(strength));
      });
    }, onComplete: reset });
    return () => { animation.kill(); reset(); };
  }, [revealed, reduce, filterId, lines.length]);
  useGSAP(() => {
    const words = root.current?.querySelectorAll<HTMLElement>("[data-reveal-word]");
    if (!words?.length) return;
    if (reduce) { gsap.set(words, { yPercent: 0, autoAlpha: 1 }); return; }
    if (revealed) gsap.fromTo(words, { yPercent: 115, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: .85, stagger: .045, ease: "power3.out", overwrite: true });
    else gsap.set(words, { yPercent: 115, autoAlpha: 0 });
  }, { scope: root, dependencies: [revealed, reduce], revertOnUpdate: true });
  return (
    <div ref={root} className={cn("relative z-10", center && "text-center")}>
      <svg aria-hidden className="pointer-events-none absolute h-0 w-0" focusable="false">
        <defs>
          {lines.map((_, i) => (
            <filter key={i} id={`${filterId}-${i}`} x="-10%" y="-40%" width="120%" height="180%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.008 0.022" numOctaves={1} seed={i + 4} result="wave" />
              <feDisplacementMap ref={(node) => { displacements.current[i] = node; }} in="SourceGraphic" in2="wave" scale={0} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          ))}
        </defs>
      </svg>
      <h2 className="sr-only">{title}</h2>
      <ul aria-hidden className="font-impact uppercase tracking-[-0.045em] text-current" style={{ fontSize: compact ? `max(22px, min(${u(58)}, 5vw))` : `max(32px, min(${u(68)}, 5.4vw))` }}>
        {lines.map((line, i) => {
          return (
            <li key={i} ref={(node) => { rows.current[i] = node; }} className="whitespace-nowrap leading-[0.97]">
              {line.map((w, j) => (
                <span key={j}>
                  {j > 0 && " "}
                  <span className="inline-block overflow-hidden align-bottom" style={{ paddingBlock: "0.06em", marginBlock: "-0.06em" }}>
                    <span data-reveal-word className={cn("inline-block", w.weight)}>
                      {w.text}
                    </span>
                  </span>
                </span>
              ))}
            </li>
          );
        })}
      </ul>
      {/* Plain text for screen readers */}
      <p className="sr-only">{lines.map((l) => l.map((w) => w.text).join(" ")).join(", ")}</p>
    </div>
  );
}

/** The panel controls both entrances. Only the inner artwork drifts. */
function Ghost({ children, className, reverse = false }: { children: React.ReactNode; className?: string; reverse?: boolean }) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (!image.current || reduce) return;
    gsap.to(image.current, { y: reverse ? 14 : -14, rotation: reverse ? -3 : 3, duration: 3.75, repeat: -1, yoyo: true, ease: "sine.inOut" });
  }, { scope: root, dependencies: [reverse, reduce], revertOnUpdate: true });
  return (
    <div ref={root} data-face aria-hidden className={cn("pointer-events-none", className)}>
      <div ref={image}>{children}</div>
    </div>
  );
}

const collaborators: Word[][] = [
  [W("The End,"), W("Porto Rocha")],
  [W("Andus"), W("FP7McCann")],
  [W("Publicis"), W("&"), W("Them Again")],
];


function EyeVideo({ className }: { className: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    let visible = false;
    const sync = () => {
      if (visible && !document.hidden) {
        if (!element.getAttribute("src")) element.src = "/videos/eye.mp4";
        element.play().catch(() => {});
      } else element.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); element.pause(); };
  }, []);
  return <video ref={video} poster="/images/eye.png" muted loop playsInline preload="none" className={className} />;
}

function Collaborators() {
  const transition = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [revealed, setRevealed] = useState(false);
  useGSAP(() => {
    if (!transition.current || !panel.current) return;
    if (reduce) { gsap.set(panel.current, { clearProps: "clip-path" }); setRevealed(true); return; }
    const faces = gsap.fromTo(panel.current.querySelectorAll("[data-face]"),
      { autoAlpha: 0, scale: .55, y: (i: number) => i === 0 ? -45 : 45 },
      { autoAlpha: 1, scale: 1, y: 0, paused: true, ease: "power2.out" },
    );
    const apply = (progress: number) => {
      const p = Math.min(1, progress * 3);
      // Wait for the clip to clear both corners, then hold both faces before the fire.
      faces.progress(gsap.utils.clamp(0, 1, (progress - 1 / 3) / .22));
      if (panel.current) gsap.set(panel.current, { clipPath: curvedReveal(p) });
      if (p >= .65) setRevealed(true);
      else if (p < .1) setRevealed(false);
    };
    gsap.set(panel.current, { clipPath: curvedReveal(0) });
    // The flame rises over the faces only during the final fifth of the scroll.
    const update = (self: ScrollTrigger) => {
      apply(self.progress);
      panel.current?.style.setProperty("--work-distance", Math.min(101, (1 - self.progress) * 505) + "%");
    };
    const trigger = ScrollTrigger.create({
      trigger: transition.current, start: "top top", end: "bottom bottom",
      onUpdate: update, onRefresh: update,
    });
    update(trigger);
  }, { scope: transition, dependencies: [reduce], revertOnUpdate: true });
  return (
    <div ref={transition} className="relative -mt-[120svh] h-[220svh] motion-reduce:mt-0 motion-reduce:h-auto">
    <div ref={panel} data-nav="light" className="collaborators-panel noise-surface sticky top-0 flex h-svh min-h-[480px] items-center justify-center overflow-hidden px-5 text-white">
      <GridLines cols={5} rows={4} absolute color="#fff" />
      <Ghost className="absolute left-0 top-0 origin-center">
        <Image src="/images/scream-ghost.png" alt="" width={937} height={1678} className="h-auto" style={{ width: `max(90px, ${u(161)})` }} />
      </Ghost>
      <Ghost className="absolute bottom-0 right-0 origin-center" reverse>
        <Image src="/images/scream-ghost.png" alt="" width={937} height={1678} className="h-auto -scale-x-100" style={{ width: `max(84px, ${u(148)})` }} />
      </Ghost>
      <WorkFlame />
      <Lines lines={collaborators} title="Brands and collaborators" revealed={revealed} center compact />
    </div>
    </div>
  );
}

/** Services retain their own panel; collaborators follow in their own full-height panel. */
export function Clients({ overlap = false }: { overlap?: boolean }) {
  const transition = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [revealed, setRevealed] = useState(false);
  useGSAP(() => {
    if (!transition.current || !panel.current) return;
    if (reduce) { gsap.set(panel.current, { clearProps: "clip-path" }); setRevealed(true); return; }
    const apply = (progress: number) => {
      const p = Math.min(1, progress * 2);
      if (panel.current) gsap.set(panel.current, { clipPath: curvedReveal(p) });
      if (p >= .65) setRevealed(true);
      else if (p < .1) setRevealed(false);
    };
    gsap.set(panel.current, { clipPath: curvedReveal(0) });
    const trigger = ScrollTrigger.create({ trigger: transition.current, start: "top top", end: "bottom bottom", onUpdate: self => apply(self.progress) });
    apply(trigger.progress);
  }, { scope: transition, dependencies: [reduce], revertOnUpdate: true });
  return (
    <section id="clients" className={cn("relative", overlap && "-mt-[100svh] motion-reduce:mt-0")}>
      <div ref={transition} className="relative h-[220svh] motion-reduce:h-auto">
      <div ref={panel} data-nav="dark" className="sticky top-0 flex h-svh min-h-[560px] items-center justify-center overflow-hidden bg-[#e2e2e2] noise-grain px-5 text-black [perspective:1000px]">
      <GridLines cols={5} rows={4} absolute color="#000" />
        <div aria-hidden className="pointer-events-none absolute left-0 top-0 origin-center w-[30vw] max-w-[510px]">
          <EyeVideo className="aspect-[709/552] w-full object-cover [mask-image:linear-gradient(to_right,transparent,#000_18%,#000_82%,transparent),linear-gradient(to_bottom,transparent,#000_18%,#000_82%,transparent)] [mask-composite:intersect]" />
        </div>
        <div aria-hidden className="pointer-events-none absolute bottom-0 right-0 origin-center w-[30vw] max-w-[510px]">
          <EyeVideo className="-scale-x-100 aspect-[709/552] w-full object-cover [mask-image:linear-gradient(to_right,transparent,#000_18%,#000_82%,transparent),linear-gradient(to_bottom,transparent,#000_18%,#000_82%,transparent)] [mask-composite:intersect]" />
        </div>
        <Lines lines={services} title="What I do" revealed={revealed} />
      </div>
      </div>
      <Collaborators />
    </section>
  );
}
