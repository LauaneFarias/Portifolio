"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { heroLoop, poster, works, type Work } from "@/lib/work";
import { useProjectTransition } from "./ProjectTransition";
import mediaSizes from "@/lib/projectMediaSizes.json";
import styles from "./WorkIndex.module.css";

// Standalone social clips: no case page, each opens straight into a player.
// Social reels, ordered loosely by series.
const clipGroups: [string, number[]][] = [
  ["Brand motifs", [5, 6, 7, 8]],
  ["Saudi Made", [10, 9, 11]],
  ["Campaign posts", [12, 13, 14]],
  ["Product features", [15, 16, 17]],
];
const sizes = mediaSizes as Record<string, { width: number; height: number }>;
const socialGroups = clipGroups.map(([title, ids]) => ({ title, clips: ids.map(id => {
  const src = `/films/social/ceer-${String(id).padStart(2, "0")}.mp4`;
  return { src, client: "CEER", ...(sizes[src] || { width: 1280, height: 720 }) };
}) }));
const socialClips = socialGroups.flatMap(group => group.clips);
type Clip = typeof socialClips[number];

const projects = works.filter(project => project.slug !== "cartier");
const filters = ["All projects", "2D", "3D", "Social media"] as const;
type Filter = typeof filters[number];
const matchesFilter = (project: Work, filter: Filter) => filter === "All projects" || (filter !== "Social media" && project.category === filter);
const countFor = (filter: Filter) => filter === "Social media" ? socialClips.length : projects.filter(project => matchesFilter(project, filter)).length;
const filterLabel = (filter: Filter) => filter === "2D" || filter === "3D" ? `${filter} motion` : filter;

function ClipCard({ clip, onOpen }: { clip: Clip; onOpen: (clip: Clip) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  const [active, setActive] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <li ref={ref}>
    <button type="button" className={`${styles.card} ${styles.clip}`} onClick={() => onOpen(clip)} aria-label={`Play ${clip.client} social video`}>
      <div className={styles.media} style={{ aspectRatio: "9 / 16" }}>
        <video src={`${clip.src}#t=1`} muted loop playsInline preload="metadata" autoPlay={active && !reduce} ref={node => { if (!node) return; if (active && !reduce) node.play().catch(() => {}); else node.pause(); }} aria-hidden />
      </div>
    </button>
  </li>;
}

function ClipPlayer({ clip, onClose }: { clip: Clip; onClose: () => void }) {
  const root = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);
  const reduce = useReducedMotion();
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (reduce || !root.current) { onClose(); return; }
    gsap.to(root.current, { autoAlpha: 0, duration: .2, onComplete: onClose });
  }, [onClose, reduce]);
  useEffect(() => {
    if (!root.current) return;
    gsap.fromTo(root.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduce ? 0 : .25 });
  }, [reduce]);
  useEffect(() => {
    const dialog = root.current!;
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.documentElement.style.overflow = overflow;
    };
  }, []);
  return <dialog ref={root} onCancel={event => { event.preventDefault(); close(); }} role="dialog" aria-modal aria-label={`${clip.client} social video`} className={styles.player} onClick={close}>
    <video src={clip.src} controls autoPlay playsInline ref={node => { node?.play().catch(() => { node.muted = true; node.play().catch(() => {}); }); }} onClick={event => event.stopPropagation()} style={{ aspectRatio: `${clip.width} / ${clip.height}` }} />
    <button type="button" className={styles.playerClose} onClick={close} autoFocus>Close</button>
  </dialog>;
}

function ProjectCard({ project }: { project: Work }) {
  const [active, setActive] = useState(false);
  const cardRef = useRef<HTMLLIElement>(null);
  const reduce = useReducedMotion();
  const open = useProjectTransition();
  useEffect(() => {
    const element = cardRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <li ref={cardRef}>
    <Link className={styles.card} href={`/work/${project.slug}`}
      onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const media = event.currentTarget.querySelector<HTMLElement>("[data-project-image]");
        open(project, media ?? event.currentTarget);
      }}>
      <div className={styles.media} data-project-image>
        <img src={poster(project)} alt="" loading="lazy" width={project.width} height={project.height} />
        {active && !reduce && <video src={heroLoop(project)} poster={poster(project)} autoPlay muted playsInline loop aria-hidden />}
      </div>
      <div className={styles.caption}>
        <div><h2>{project.tag}</h2><p>{project.client}</p></div>
        <span aria-hidden className={styles.arrow}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 18 18 6M6 6h12v12" /></svg></span>
      </div>
      <span className="sr-only">View project</span>
    </Link>
  </li>;
}

export function WorkIndex() {
  const [filter, setFilter] = useState<Filter>("All projects");
  const [clip, setClip] = useState<Clip | null>(null);
  const closeClip = useCallback(() => setClip(null), []);
  const visible = filter === "Social media" ? [] : projects.filter(project => matchesFilter(project, filter));
  return <main className={styles.page} data-nav="light">
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>Selected work</p><h1>{filterLabel(filter)}</h1></div>
      <p className={styles.count} aria-live="polite" aria-atomic="true"><span className="sr-only">Projects: </span>({String(countFor(filter)).padStart(2, "0")})</p>
    </header>
    <div className={styles.layout}>
      <aside className={styles.filters} aria-label="Project filters">
        <p>Explore the work</p>
        <div className={styles.options}>
          {filters.map(item => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}><span>{filterLabel(item)}</span><span className={styles.filterCount} aria-hidden>{String(countFor(item)).padStart(2, "0")}</span></button>)}
        </div>
      </aside>
      {filter === "Social media"
        ? <ul className={`${styles.grid} ${styles.clipGrid}`} aria-label="Social media videos">{socialClips.map(item => <ClipCard key={item.src} clip={item} onOpen={setClip} />)}</ul>
        : <>{visible.length === 0 && <p>No projects in this category yet.</p>}
          <ul className={styles.grid} aria-label="Projects">{visible.map(project => <ProjectCard key={project.slug} project={project} />)}</ul></>}
    </div>
    {clip && <ClipPlayer key={clip.src} clip={clip} onClose={closeClip} />}
  </main>;
}
