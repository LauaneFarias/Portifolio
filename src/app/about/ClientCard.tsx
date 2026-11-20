"use client";

import Link from "next/link";
import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";
import styles from "./about.module.css";

export function ClientCard({ name, project, slug, linked = true }: { name: string; project: string; slug: string; linked?: boolean }) {
  const [active, setActive] = useState(false);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 400, damping: 35 });
  const sy = useSpring(y, { stiffness: 400, damping: 35 });
  const position = (clientX: number, clientY: number, jump = false) => {
    const width = Math.min(320, window.innerWidth - 32);
    x.set(Math.max(16, Math.min(window.innerWidth - width - 16, clientX + 22)));
    y.set(Math.max(16, Math.min(window.innerHeight - width * 9 / 16 - 16, clientY + 22)));
    if (jump) { sx.jump(x.get()); sy.jump(y.get()); }
  };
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
  const content = <><span className={styles.clientName}>{name}</span><span className={styles.clientProject}>{project}{linked && <span aria-hidden>↗</span>}</span></>;
  return <>
    {linked ? <Link href={`/work/${slug}`} {...props}>{content}</Link> : <div {...props}>{content}</div>}
    {active && createPortal(<motion.div aria-hidden className={styles.floatingProject} style={{ x: reduce ? x : sx, y: reduce ? y : sy }} initial={{ opacity: 0, scale: .95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduce ? 0 : .2 }}>
      {reduce ? <img src={`/films/poster/${slug}.jpg`} alt="" /> : <video src={`/films/preview/${slug}.mp4`} poster={`/films/poster/${slug}.jpg`} autoPlay muted loop playsInline />}
    </motion.div>, document.body)}
  </>;
}
