"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import styles from "./about.module.css";

export function ProcessPreview({ slug, label }: { slug: string; label: string }) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: .15 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <figure ref={ref} className={styles.processPreview}>
    <div><img src={`/films/poster/${slug}.webp`} width="1024" height="576" alt="" loading="lazy" />
    {visible && !reduce && <video src={`/films/hero/${slug}.mp4`} poster={`/films/poster/${slug}.webp`} autoPlay muted loop playsInline aria-hidden />}</div>
    <figcaption>{label}</figcaption>
  </figure>;
}
