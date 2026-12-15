"use client";

import { useRef, type ReactNode, type PointerEvent } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import styles from "./about.module.css";

export function ServiceCard({ children }: { children: ReactNode }) {
  const bounds = useRef<DOMRect | null>(null);
  const reduced = useReducedMotion();
  const card = useRef<HTMLElement>(null);
  function move(event: PointerEvent<HTMLElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const rect = bounds.current;
    if (!rect) return;
    const px = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
    const py = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
    gsap.to(card.current, { rotateX: -py * 9, rotateY: px * 9, y: -8, duration: .45, ease: "power3.out", overwrite: true, transformPerspective: 900 });
  }
  function reset() {
    bounds.current = null;
    gsap.to(card.current, { rotateX: 0, rotateY: 0, y: 0, duration: .55, ease: "elastic.out(1, 0.55)", overwrite: true });
  }
  return <article ref={card}
    className={styles.serviceCard}
    onPointerEnter={event => { bounds.current = event.currentTarget.getBoundingClientRect(); move(event); }}
    onPointerMove={move}
    onPointerLeave={reset}
    onPointerCancel={reset}
  >{children}</article>;
}
