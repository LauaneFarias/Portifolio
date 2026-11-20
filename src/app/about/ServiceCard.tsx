"use client";

import { useRef, type ReactNode, type PointerEvent } from "react";
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";
import styles from "./about.module.css";

export function ServiceCard({ children }: { children: ReactNode }) {
  const bounds = useRef<DOMRect | null>(null);
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const lift = useMotionValue(0);
  const rotateX = useSpring(x, { stiffness: 180, damping: 22 });
  const rotateY = useSpring(y, { stiffness: 180, damping: 22 });
  const offsetY = useSpring(lift, { stiffness: 180, damping: 22 });
  function move(event: PointerEvent<HTMLElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const rect = bounds.current;
    if (!rect) return;
    const px = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
    const py = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
    x.set(-py * 9);
    y.set(px * 9);
    lift.set(-8);
  }
  function reset() {
    bounds.current = null;
    x.set(0);
    y.set(0);
    lift.set(0);
  }
  return <motion.article
    className={styles.serviceCard}
    style={{ rotateX, rotateY, y: offsetY, transformPerspective: 900 }}
    onPointerEnter={event => { bounds.current = event.currentTarget.getBoundingClientRect(); move(event); }}
    onPointerMove={move}
    onPointerLeave={reset}
    onPointerCancel={reset}
  >{children}</motion.article>;
}
