"use client";

import Image from "next/image";
import Link from "next/link";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useCallback, useEffect, useRef, useState } from "react";
import { works, poster, preview } from "@/lib/work";
import { useProjectTransition } from "./ProjectTransition";
import { getLenis } from "./SmoothScroll";
import styles from "./LayeredWorkSlider.module.css";

const projects = works.filter(work => work.slug !== "cartier");
export const workSlideCount = projects.length;
const wrap = (index: number) => (index + projects.length) % projects.length;
const ease = "power3.inOut";

export function LayeredWorkSlider({ embedded = false, eyesBackground = false, activeIndex = 0, onStep }: { embedded?: boolean; eyesBackground?: boolean; activeIndex?: number; onStep?: (direction: number) => void }) {
  const [slide, setSlide] = useState({ index: 0, direction: 1, serial: 0 });
  const reduce = useReducedMotion();
  const openProject = useProjectTransition();
  const [cursorVisible, setCursorVisible] = useState(false);
  const cursorX = useRef<((value: number) => void) | null>(null);
  const cursorY = useRef<((value: number) => void) | null>(null);
  const root = useRef<HTMLElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const titleRow = useRef<HTMLDivElement>(null);
  const previewCard = useRef<HTMLDivElement>(null);
  const projectCursor = useRef<HTMLDivElement>(null);
  const progressBar = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (!root.current) return;
    cursorX.current = gsap.quickTo(projectCursor.current, "x", { duration: reduce ? 0 : .28, ease: "power3.out" });
    cursorY.current = gsap.quickTo(projectCursor.current, "y", { duration: reduce ? 0 : .28, ease: "power3.out" });
    return () => { cursorX.current = null; cursorY.current = null; };
  }, { scope: root, dependencies: [reduce] });
  useGSAP(() => {
    if (!backdrop.current || !titleRow.current || !previewCard.current) return;
    const duration = reduce ? .01 : .95;
    gsap.fromTo(backdrop.current, { clipPath: reduce ? "inset(0)" : "inset(70% 39% 0% 39% round 10px)", opacity: reduce ? 0 : 1 }, { clipPath: "inset(0% 0% 0% 0% round 0px)", opacity: 1, duration: reduce ? .15 : 1.05, ease, overwrite: true });
    gsap.fromTo(titleRow.current, { xPercent: reduce ? 0 : slide.direction * 55, opacity: 0 }, { xPercent: 0, opacity: 1, duration, ease, overwrite: true });
    gsap.fromTo(previewCard.current, { xPercent: reduce ? 0 : slide.direction * 110, opacity: 0 }, { xPercent: 0, opacity: 1, duration, ease, overwrite: true });
    if (progressBar.current) gsap.to(progressBar.current, { scaleX: (slide.index + 1) / projects.length, duration: reduce ? 0 : .7, ease: "power2.out", overwrite: true });
  }, { scope: root, dependencies: [slide.serial, reduce], revertOnUpdate: false });
  useGSAP(() => {
    if (!projectCursor.current) return;
    gsap.to(projectCursor.current, { autoAlpha: cursorVisible ? 1 : 0, duration: reduce ? 0 : .2, overwrite: true });
  }, { dependencies: [cursorVisible, reduce] });
  const moveCursor = (event: React.PointerEvent<HTMLAnchorElement>, jump = false) => {
    if (event.pointerType !== "mouse") return;
    const rect = root.current?.getBoundingClientRect();
    const x = event.clientX - (rect?.left ?? 0);
    const y = event.clientY - (rect?.top ?? 0);
    if (jump && projectCursor.current) gsap.set(projectCursor.current, { x, y });
    cursorX.current?.(x);
    cursorY.current?.(y);
    setCursorVisible(true);
  };
  const lock = useRef(0);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const work = projects[slide.index];
  useEffect(() => {
    if (!embedded) return;
    setCursorVisible(false);
    setSlide(previous => previous.index === activeIndex ? previous : ({ index: activeIndex, direction: activeIndex > previous.index ? 1 : -1, serial: previous.serial + 1 }));
  }, [embedded, activeIndex]);
  const navigate = useCallback((direction: number) => {
    if (embedded) { onStep?.(direction); return; }
    if (performance.now() < lock.current) return;
    setCursorVisible(false);
    lock.current = performance.now() + (reduce ? 200 : 1150);
    setSlide(previous => ({ index: wrap(previous.index + direction), direction, serial: previous.serial + 1 }));
  }, [reduce, embedded, onStep]);

  useEffect(() => {
    if (embedded) return;
    getLenis()?.stop();
    const element = root.current;
    let amount = 0;
    let lastWheel = 0;
    const wheel = (event: WheelEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      const now = performance.now();
      if (now < lock.current) { amount = 0; return; }
      if (now - lastWheel > 180) amount = 0;
      lastWheel = now;
      amount += Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(amount) > 55) { navigate(Math.sign(amount)); amount = 0; }
    };
    element?.addEventListener("wheel", wheel, { passive: false });
    return () => { element?.removeEventListener("wheel", wheel); getLenis()?.start(); };
  }, [navigate, embedded]);

  const projectClick: React.MouseEventHandler<HTMLAnchorElement> = event => {
    if (dragged.current) { event.preventDefault(); return; }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openProject(work, root.current);
  };

  const Tag = embedded ? "section" : "main";
  const Title = embedded ? "h2" : "h1";
  return <Tag ref={root} className={`${styles.page} ${embedded ? styles.embedded : ""} ${eyesBackground ? styles.eyesPage : ""}`} data-nav={eyesBackground ? "dark" : "light"} aria-label="Selected work" tabIndex={0}
    onKeyDown={event => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); navigate(1); }
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); navigate(-1); }
    }}
    onPointerDown={event => { pointer.current = { x: event.clientX, y: event.clientY }; dragged.current = false; }}
    onPointerMove={event => {
      if (pointer.current && Math.hypot(event.clientX - pointer.current.x, event.clientY - pointer.current.y) > 12) dragged.current = true;
    }}
    onPointerCancel={() => { pointer.current = null; }}
    onPointerUp={event => {
      if (!pointer.current) return;
      const dx = event.clientX - pointer.current.x;
      const dy = event.clientY - pointer.current.y;
      pointer.current = null;
      if (embedded && Math.abs(dy) >= Math.abs(dx)) return;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 45) navigate((Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? 1 : -1);
    }}>
    {eyesBackground ? <div className={styles.eyesBackdrop} aria-hidden>
      {reduce ? <img src="/images/eye.png" alt="" /> : <video src="/videos/eye.mp4" poster="/images/eye.png" autoPlay muted loop playsInline />}
      <span />
    </div> : <div ref={backdrop} className={styles.backdrop} aria-hidden style={{ zIndex: slide.serial + 1 }}>
        <Image src={poster(work)} alt="" fill priority sizes="100vw" draggable={false} />
        {!reduce && <video src={preview(work)} poster={poster(work)} autoPlay muted loop playsInline aria-hidden />}
      </div>}
    {!eyesBackground && <div className={styles.shade} />}
    {eyesBackground && <p className={styles.workLabel}>Selected work</p>}
    <div className={styles.counter} aria-live="polite"><span>{String(slide.index + 1).padStart(2, "0")}</span><span className={styles.track}><i ref={progressBar} /></span><span>{String(projects.length).padStart(2, "0")}</span></div>
    <div className={styles.titles}>
        <div ref={titleRow} className={styles.titleRow} key={slide.serial}>
          <button className={styles.previous} onClick={() => navigate(-1)} tabIndex={-1}>{projects[wrap(slide.index - 1)].client}</button>
          <Link href={`/work/${work.slug}`} className={styles.activeTitle} onClick={projectClick} draggable={false}><Title>{work.client}</Title></Link>
          <button className={styles.next} onClick={() => navigate(1)} tabIndex={-1}>{projects[wrap(slide.index + 1)].client}</button>
        </div>
    </div>
    <div className={styles.previewSlot}>
        <div ref={previewCard} key={slide.serial} className={styles.previewCard}>
          <Link href={`/work/${work.slug}`} aria-label={`View ${work.client} — ${work.tag}`} onClick={projectClick} draggable={false}
            onPointerEnter={event => moveCursor(event, true)} onPointerMove={event => moveCursor(event)}
            onPointerLeave={() => setCursorVisible(false)} onBlur={() => setCursorVisible(false)}
            onFocus={event => {
              if (!event.currentTarget.matches(":focus-visible")) return;
              const rect = event.currentTarget.getBoundingClientRect();
              const parent = root.current?.getBoundingClientRect();
              const x = rect.left + rect.width / 2 - (parent?.left ?? 0);
              const y = rect.top + rect.height / 2 - (parent?.top ?? 0);
              if (projectCursor.current) gsap.set(projectCursor.current, { x, y });
              cursorX.current?.(x); cursorY.current?.(y); setCursorVisible(true);
            }}>
            <Image src={poster(work)} alt={`${work.client} — ${work.tag}`} fill sizes="(max-width: 600px) 53vw, 27vw" draggable={false} />
            {!reduce && <video src={preview(work)} poster={poster(work)} autoPlay muted loop playsInline aria-hidden />}
          </Link>
        </div>
    </div>
    <div ref={projectCursor} className={styles.projectCursor} aria-hidden>
      <div className={styles.cursorRing}>
        <span className={styles.cursorPulse} />
        <img src="/v1/ring.svg" alt="" width="110" height="110" />
        <span className={styles.cursorText}>View project</span>
      </div>
    </div>
    <span className={styles.hint}>Scroll or drag to explore</span>
  </Tag>;
}
