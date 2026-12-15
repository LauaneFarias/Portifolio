"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import styles from "./about.module.css";

export function ClientCard({ name, project, slug, linked = true }: { name: string; project: string; slug: string; linked?: boolean }) {
  const [active, setActive] = useState(false);
  const reduce = useReducedMotion();
  const floating = useRef<HTMLDivElement>(null);
  const moveX = useRef<((value: number) => void) | null>(null);
  const moveY = useRef<((value: number) => void) | null>(null);
  const positionNow = useRef({ x: 0, y: 0 });
  const position = (clientX: number, clientY: number, jump = false) => {
    const width = Math.min(320, window.innerWidth - 32);
    positionNow.current = {
      x: Math.max(16, Math.min(window.innerWidth - width - 16, clientX + 22)),
      y: Math.max(16, Math.min(window.innerHeight - width * 9 / 16 - 16, clientY + 22)),
    };
    if (!floating.current) return;
    if (jump || reduce) gsap.set(floating.current, positionNow.current);
    else {
      moveX.current?.(positionNow.current.x);
      moveY.current?.(positionNow.current.y);
    }
  };
  useEffect(() => {
    const el = floating.current;
    if (!active || !el) return;
    gsap.set(el, positionNow.current);
    gsap.fromTo(el, { autoAlpha: 0, scale: .95 }, { autoAlpha: 1, scale: 1, duration: reduce ? 0 : .2, ease: "power2.out", overwrite: true });
    moveX.current = gsap.quickTo(el, "x", { duration: reduce ? 0 : .12, ease: "power3.out", overwrite: "auto" });
    moveY.current = gsap.quickTo(el, "y", { duration: reduce ? 0 : .12, ease: "power3.out", overwrite: "auto" });
    return () => {
      moveX.current = null;
      moveY.current = null;
      gsap.killTweensOf(el);
    };
  }, [active, reduce]);
  const props = {
    className: `${styles.client} ${styles.previewClient}`,
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => { if (event.pointerType === "mouse") { position(event.clientX, event.clientY, true); setActive(true); } },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => { if (event.pointerType === "mouse") position(event.clientX, event.clientY); },
    onPointerLeave: () => setActive(false),
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.matches(":focus-visible")) return;
      const rect = event.currentTarget.getBoundingClientRect();
      position(rect.left + rect.width / 2, rect.top, true); setActive(true);
    },
    onBlur: () => setActive(false),
  };
  const content = <><span className={styles.clientName}>{name}</span><span className={styles.clientProject}>{project}{linked && <span className={styles.clientArrow} aria-hidden><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 18 18 6M6 6h12v12" /></svg></span>}</span></>;
  return <>
    {linked ? <Link href={`/work/${slug}`} {...props}>{content}</Link> : <div {...props}>{content}</div>}
    {active && createPortal(<div ref={floating} aria-hidden className={styles.floatingProject}>
      {reduce ? <img src={`/films/poster/${slug}.jpg`} alt="" /> : <video src={`/films/preview/${slug}.mp4`} poster={`/films/poster/${slug}.jpg`} autoPlay muted loop playsInline />}
    </div>, document.body)}
  </>;
}
