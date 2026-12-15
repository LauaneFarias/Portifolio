"use client";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useIntroDone } from "@/components/Intro";
import styles from "./about.module.css";

export function TypingTitle() {
  const ref = useRef<HTMLHeadingElement>(null);
  const ready = useIntroDone();
  const reduce = useReducedMotion();
  const title = "Hey, I’m Marcelo.";
  useGSAP(() => {
    const heading = ref.current;
    if (!heading || !ready) return;
    const letters = heading.querySelectorAll<HTMLElement>(`.${styles.typingLetter}`);
    if (reduce) { gsap.set(letters, { autoAlpha: 1, clearProps: "transform" }); return; }
    gsap.fromTo(letters, { autoAlpha: 0, yPercent: 35 }, { autoAlpha: 1, yPercent: 0, duration: .22, stagger: .065, ease: "power2.out", scrollTrigger: { trigger: heading, start: "top 85%", once: true } });
  }, { scope: ref, dependencies: [ready, reduce], revertOnUpdate: true });
  return <h2 ref={ref} aria-label={title} className={styles.typingTitle}>
    <span aria-hidden>{Array.from(title).map((letter, index) => <span key={index} className={styles.typingLetter} style={{ animationDelay: `${index * 65}ms`, visibility: reduce ? "visible" : undefined }}>{letter}</span>)}</span>
  </h2>;
}
