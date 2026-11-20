"use client";

import { ProjectImage } from "./ProjectImage";
import { ProjectVideo } from "./ProjectVideo";
import { FilmPreviewButton } from "./FilmPreviewButton";
import mediaSizes from "@/lib/projectMediaSizes.json";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, useMotionValue } from "framer-motion";
import { type Work } from "@/lib/work";
import { getLenis } from "@/components/SmoothScroll";
import dynamic from "next/dynamic";
import { useProjectTransition } from "./ProjectTransition";
import projectMedia from "@/lib/projectMedia.json";
import projectContent from "@/lib/projectContent.json";
import { projectMotion } from "@/lib/projectMotion";
import styles from "./ProjectPage.module.css";

const FilmPlayer = dynamic(() => import("@/components/FilmPlayer").then(module => module.FilmPlayer));

export function ProjectPage({ work, next }: { work: Work; next: Work }) {
  const transitionToProject = useProjectTransition();
  const content: { source: string; role: string; description: string[]; credits: string; creditRows?: { role: string; name: string }[]; creditNote?: string; software?: string } | undefined = projectContent[work.slug as keyof typeof projectContent];
  const [playing, setPlaying] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const titleArea = useRef<HTMLElement>(null);
  const { scrollYProgress: titleProgress } = useScroll({ target: titleArea, offset: ["start start", "end start"] });
  const titleScale = useTransform(titleProgress, [0, 1], [1, .2]);
  const largeOpacity = useTransform(titleProgress, [.65, .95], [1, 0]);
  const nextPreview = useRef<HTMLAnchorElement>(null);
  const nextProgress = useMotionValue(0);
  const [secondsLeft, setSecondsLeft] = useState(5);
  useEffect(() => {
    const element = nextPreview.current;
    if (!element) return;
    let visible = false;
    let elapsed = 0;
    let last = performance.now();
    let advanced = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    nextProgress.set(0);
    setSecondsLeft(5);
    const tick = () => {
      const now = performance.now();
      elapsed += now - last;
      last = now;
      nextProgress.set(Math.min(1, elapsed / 5000));
      setSecondsLeft(Math.max(0, Math.ceil((5000 - elapsed) / 1000)));
      if (elapsed >= 5000 && !advanced) {
        advanced = true;
        clearInterval(timer);
        transitionToProject(next, element);
      }
    };
    const sync = () => {
      clearInterval(timer);
      last = performance.now();
      if (visible && !document.hidden && !playing && !advanced) timer = setInterval(tick, 50);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .95;
      if (!visible) { elapsed = 0; nextProgress.set(0); setSecondsLeft(5); }
      sync();
    }, { threshold: [0, .95, 1] });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => { observer.disconnect(); clearInterval(timer); document.removeEventListener("visibilitychange", sync); };
  }, [work.slug, next, playing, nextProgress, transitionToProject]);
  const animatedMedia = projectMedia[work.slug as keyof typeof projectMedia];
  useEffect(() => {
    getLenis()?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event("tone:refresh"));
    getLenis()?.resize();
  }, [work.slug]);
  const play = (element: HTMLElement) => { opener.current = element; setPlaying(true); };
  const close = () => { setPlaying(false); opener.current?.focus({ preventScroll: true }); };
  return (
    <main key={work.slug} className={styles.page} data-nav="light">
      <section className={styles.journey} style={{ "--media-ratio": work.width / work.height, "--gallery-ratio": work.slug === "puma-al-hilal" ? 1 : work.width / work.height } as CSSProperties}>
        <div className={styles.viewport}>
          <button type="button" className={styles.cover} data-nav={work.slug === "jeph-3d-glass" ? "dark" : undefined} aria-label={`Watch ${work.client}: ${work.tag}`} onClick={e => play(e.currentTarget)}><ProjectVideo key={work.slug} work={work} cover paused={playing} className={styles.coverMedia} /></button>
          <header ref={titleArea} className={styles.hero}>
            <motion.div style={reduce ? undefined : { scale: titleScale, opacity: largeOpacity }}>
              <h1><span>{work.client}</span><span>{work.tag}</span></h1>
              <span className={styles.category}>{work.category} Motion design</span>
            </motion.div>
          </header>
          <article className={styles.intro}>
            <span className={styles.eyebrow}>Description</span>
            <div className={styles.description}>{content?.description.length ? content.description.map((paragraph, index) => <p key={index}>{paragraph}</p>) : <p>{work.tag} — a {work.category} motion project for {work.client}.</p>}</div>
            <div className={styles.details}>
              <button type="button" className={styles.play} onClick={(e) => play(e.currentTarget)}><span aria-hidden="true">▶</span> Watch film <span aria-hidden="true">↗</span></button>
              <dl><dt>Client</dt><dd>{work.client}</dd></dl>
              <dl><dt>My role</dt><dd>{content?.role || `${work.category} Motion design`}</dd></dl>
            </div>
          </article>
          <div className={styles.gallery} data-layout={work.slug === "netflix-tudum" ? "editorial" : "paired"}>
            <FilmPreviewButton work={work} paused={playing} onPlay={play} />
            {(animatedMedia || [1,2,3,4].map(frame => `/project-stills/${work.slug}-${frame}.png`)).map((src, index) => <motion.figure key={src} data-nav={work.slug === "jeph-3d-glass" ? "dark" : undefined} data-format={((mediaSizes as Record<string, { width: number; height: number }>)[src]?.width || 1600) / ((mediaSizes as Record<string, { width: number; height: number }>)[src]?.height || 900) < .85 ? "portrait" : "landscape"} className={`${styles.panel} ${styles.galleryPanel}`} initial={reduce ? false : { opacity: 0, y: 48 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .15 }} transition={projectMotion}><ProjectImage src={src} alt={`${work.client} — ${work.tag}, detail ${index + 1}`} fullWidth={work.slug === "netflix-tudum" && index % 3 === 2} className={styles.media} /></motion.figure>)}
          </div>
          {content && <article className={styles.credits}><div><span className={styles.eyebrow}>The team</span><h2>Project credits</h2></div><div>{content.creditRows?.length ? <dl className={styles.creditRows}>{content.creditRows.map((credit, index) => <div key={index}><dt>{credit.role}</dt><dd>{credit.name}</dd></div>)}</dl> : content.credits ? <p>{content.credits}</p> : <p>{content.role}</p>}{content.creditNote && <p className={styles.creditNote}>{content.creditNote}</p>}{content.software && <><h3>Software</h3><p>{content.software}</p></>}<a href={content.source} target="_blank" rel="noreferrer">Original project & full credits ↗</a></div></article>}
              <div className={styles.nextShell} data-nav="dark"><Link ref={nextPreview} href={`/work/${next.slug}`} className={styles.next} onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); transitionToProject(next, event.currentTarget); }} aria-label={`Next project: ${next.client} — ${next.tag}`}>
                <div className={styles.nextImage} style={{ "--next-ratio": next.width / next.height } as CSSProperties}><ProjectVideo key={next.slug} work={next} paused={playing} className={styles.media} /></div>
                <div className={styles.nextTitle}><h2>{next.client}</h2><p>{next.tag}</p></div>
                <div className={styles.nextAction}><span>Opening in {secondsLeft}s</span><span className={styles.nextLine}><motion.span className={styles.nextFill} style={{ scaleX: nextProgress }} /></span><span aria-hidden><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16m-6-6 6 6-6 6" /></svg></span></div>
              </Link></div>
        </div>
      </section>
      <AnimatePresence>{playing && <FilmPlayer work={work} onClose={close} />}</AnimatePresence>
    </main>
  );
}
