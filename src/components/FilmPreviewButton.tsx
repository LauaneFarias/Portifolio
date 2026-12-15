"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { gsap } from "@/lib/gsap";
import { ProjectVideo } from "./ProjectVideo";
import type { Work } from "@/lib/work";
import styles from "./ProjectPage.module.css";

export function FilmPreviewButton({ work, paused, onPlay }: {
  work: Work; paused: boolean; onPlay: (element: HTMLElement) => void;
}) {
  const [visible, setVisible] = useState(false);
  const label = useRef<HTMLSpanElement>(null);
  const point = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const hide = () => setVisible(false);
    window.addEventListener("scroll", hide, { passive: true, capture: true });
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("blur", hide);
    };
  }, []);
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse" || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const width = label.current?.offsetWidth || 210;
    const height = label.current?.offsetHeight || 44;
    point.current = { x: Math.max(8, Math.min(event.clientX + 16, window.innerWidth - width - 8)), y: Math.max(8, Math.min(event.clientY + 16, window.innerHeight - height - 8)) };
    if (label.current) gsap.to(label.current, { ...point.current, duration: .08, ease: "power2.out", overwrite: true });
    setVisible(true);
  };
  useEffect(() => {
    const el = label.current;
    if (!visible || !el) return;
    gsap.set(el, point.current);
    gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: .16, ease: "power2.out" });
    return () => { gsap.killTweensOf(el); };
  }, [visible]);
  return <>
    <button type="button" className={`${styles.panel} ${styles.videoPanel} ${styles.filmCursorTarget}`}
      data-nav={work.slug === "jeph-3d-glass" ? "dark" : undefined}
      aria-label={`Watch ${work.client}: ${work.tag}`} onPointerEnter={move} onPointerMove={move}
      onPointerLeave={() => setVisible(false)} onPointerCancel={() => setVisible(false)}
      onClick={event => { setVisible(false); onPlay(event.currentTarget); }}>
      <ProjectVideo work={work} paused={paused} className={styles.media} />
      <span className={styles.videoLabel}>▶ Play film with sound</span>
    </button>
    {visible && !paused && createPortal(<span ref={label} aria-hidden="true" className={styles.filmCursor}>▶ Play film with sound</span>, document.body)}
  </>;
}
