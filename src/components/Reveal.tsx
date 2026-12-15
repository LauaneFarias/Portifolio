"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type Props = { children: React.ReactNode; className?: string; delay?: number; y?: number };

export function Reveal({ children, className, delay = 0, y = 40 }: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) { gsap.set(el, { clearProps: "all" }); return; }
    gsap.fromTo(el, { autoAlpha: 0, y }, { autoAlpha: 1, y: 0, duration: .9, delay, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 70%", once: true } });
  }, { scope: ref, dependencies: [delay, y, reduce], revertOnUpdate: true });
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
