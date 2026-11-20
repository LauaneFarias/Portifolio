"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useProjectTransition } from "@/components/ProjectTransition";
import { works, poster, preview, type Work as Project } from "@/lib/work";
import styles from "./Work.module.css";

const projects = works.filter(work => work.slug !== "cartier");

function ProjectRow({ project }: { project: Project }) {
  const row = useRef<HTMLLIElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const openProject = useProjectTransition();
  const { scrollYProgress } = useScroll({ target: row, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, .42, 1], [.78, 1, 1]);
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
    <div className={styles.meta}>
      <span>{project.client}</span>
      <span>{project.tag}</span>
    </div>
    <motion.div data-project-dock={project.slug} className={styles.media} style={{ scale: reduce ? 1 : scale }}>
      <Link href={`/work/${project.slug}`} aria-label={`View ${project.client} — ${project.tag}`} onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault(); openProject(project, event.currentTarget);
      }}>
        {reduce ? <img src={poster(project)} alt="" loading="lazy" /> : <video ref={video} src={preview(project)} poster={poster(project)} muted loop playsInline preload="none" aria-hidden />}
      </Link>
    </motion.div>
  </li>;
}

export function Work({ overlap = false }: { overlap?: boolean }) {
  const entrance = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: entrance, offset: ["start end", "start start"] });
  const radius = useTransform(scrollYProgress, [0, 1], ["50vw", "0vw"]);
  return <motion.section id="work" aria-label="Selected work" data-nav="light"
    className={`${styles.section} ${overlap ? styles.overlap : ""}`}
    style={{ borderTopLeftRadius: overlap && !reduce ? radius : 0, borderTopRightRadius: overlap && !reduce ? radius : 0 }}>
    <div ref={entrance} className={styles.entrance} aria-hidden />
    <h2 className={styles.heading}><span>Some things</span> <span>I’ve made</span></h2>
    <ol className={styles.list}>{projects.map(project => <ProjectRow key={project.slug} project={project} />)}</ol>
  </motion.section>;
}
