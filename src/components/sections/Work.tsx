"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useProjectTransition } from "@/components/ProjectTransition";
import { GridLines } from "@/components/GridLines";
import { works, poster, preview, type Work as Project } from "@/lib/work";
import { curvedReveal } from "@/lib/curvedReveal";
import styles from "./Work.module.css";

const projects = works.filter(work => work.slug !== "cartier").slice(0, 6);

function ProjectRow({ project }: { project: Project }) {
  const row = useRef<HTMLLIElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const openProject = useProjectTransition();
  const media = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (!media.current || reduce) return;
    gsap.fromTo(media.current, { scale: .78 }, { scale: 1, ease: "none", scrollTrigger: { trigger: row.current, start: "top bottom", end: "top 58%", scrub: true } });
  }, { scope: row, dependencies: [reduce], revertOnUpdate: true });
  useEffect(() => {
    const element = video.current;
    if (!element || reduce) return;
    let visible = false;
    const sync = () => {
      if (visible && !document.hidden) element.play().catch(() => {});
      else element.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { rootMargin: "100px" });
    document.addEventListener("visibilitychange", sync);
    observer.observe(element);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); element.pause(); };
  }, [reduce]);
  return <li ref={row} className={styles.row}>
    <div className={styles.projectLayout}>
    <div className={styles.meta}>
      <span>{project.client}</span>
      <span>{project.tag}</span>
    </div>
    <div ref={media} data-project-dock={project.slug} className={styles.media}>
      <Link href={`/work/${project.slug}`} aria-label={`View ${project.client} — ${project.tag}`} onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault(); openProject(project, event.currentTarget);
      }}>
        {reduce ? <img src={poster(project)} alt="" loading="lazy" /> : <video ref={video} src={preview(project)} poster={poster(project)} muted loop playsInline preload="none" aria-hidden />}
      </Link>
    </div>
    </div>
  </li>;
}

export function Work({ overlap = false }: { overlap?: boolean }) {
  const entrance = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (!overlap || reduce || !entrance.current || !section.current) { if (section.current) gsap.set(section.current, { clearProps: "clip-path" }); return; }
    const progress = { value: 0 };
    gsap.set(section.current, { clipPath: curvedReveal(0, "svh") });
    gsap.to(progress, { value: 1, ease: "none", scrollTrigger: { trigger: entrance.current, start: "top bottom", end: "top top", scrub: true }, onUpdate: () => gsap.set(section.current, { clipPath: curvedReveal(progress.value, "svh") }) });
  }, { scope: section, dependencies: [overlap, reduce], revertOnUpdate: true });
  return <section ref={section} id="work" aria-label="Selected work" data-nav="dark"
    className={`${styles.section} ${overlap ? styles.overlap : ""}`}
    >
    <div aria-hidden className="grid-scope pointer-events-none absolute inset-0 z-0">
      <GridLines cols={5} rows={4} />
    </div>
    <div ref={entrance} className={styles.entrance} aria-hidden />
    <h2 className={`${styles.heading} relative z-10`}><span>Some things</span> <span>I’ve made</span></h2>
    <ol className={`${styles.list} relative z-10`}>{projects.map(project => <ProjectRow key={project.slug} project={project} />)}</ol>
  </section>;
}
