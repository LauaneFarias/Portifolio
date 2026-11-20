"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { motion, useMotionValue } from "framer-motion";
import { ProjectVideo } from "./ProjectVideo";
import type { Work } from "@/lib/work";
import styles from "./ProjectPage.module.css";

export function FilmPreviewButton({ work, paused, onPlay }: {
  work: Work; paused: boolean; onPlay: (element: HTMLElement) => void;
}) {
  const [visible, setVisible] = useState(false);
  const label = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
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
    x.set(Math.max(8, Math.min(event.clientX + 16, window.innerWidth - width - 8)));
    y.set(Math.max(8, Math.min(event.clientY + 16, window.innerHeight - height - 8)));
    setVisible(true);
  };
  return <>
    <button type="button" className={`${styles.panel} ${styles.videoPanel} ${styles.filmCursorTarget}`}
      data-nav={work.slug === "jeph-3d-glass" ? "dark" : undefined}
      aria-label={`Watch ${work.client}: ${work.tag}`} onPointerEnter={move} onPointerMove={move}
      onPointerLeave={() => setVisible(false)} onPointerCancel={() => setVisible(false)}
      onClick={event => { setVisible(false); onPlay(event.currentTarget); }}>
      <ProjectVideo work={work} paused={paused} className={styles.media} />
      <span className={styles.videoLabel}>▶ Play film with sound</span>
    </button>
    {visible && !paused && createPortal(<motion.span ref={label} aria-hidden="true" className={styles.filmCursor}
      style={{ x, y }}>▶ Play film with sound</motion.span>, document.body)}
  </>;
}
