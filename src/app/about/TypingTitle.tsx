"use client";
import { useRef } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { useIntroDone } from "@/components/Intro";
import styles from "./about.module.css";

export function TypingTitle() {
  const ref = useRef<HTMLHeadingElement>(null);
  const visible = useInView(ref, { once: true });
  const ready = useIntroDone();
  const reduce = useReducedMotion();
  const title = "Hey, I’m Marcelo.";
  return <h2 ref={ref} aria-label={title} className={styles.typingTitle} data-typing={ready && visible}>
    <span aria-hidden>{Array.from(title).map((letter, index) => <span key={index} className={styles.typingLetter} style={{ animationDelay: `${index * 65}ms`, visibility: reduce ? "visible" : undefined }}>{letter}</span>)}</span>
  </h2>;
}
