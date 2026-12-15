"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import { ScalarSignalValue, type ScalarSignal } from "@/lib/ScalarSignal";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useCallback, useEffect, useRef, useState } from "react";
import { works, poster, heroLoop, type Work } from "@/lib/work";
import { useProjectTransition } from "./ProjectTransition";
import { getLenis } from "./SmoothScroll";
import styles from "./WorkGallery.module.css";

const DomeSurface = dynamic(() => import("./DomeSurface"), { ssr: false });

const projects = works.filter(work => work.slug !== "cartier");
const columns = 6;
const rows = 6;
// Offset each row so the same project never borders itself, including at seams.
const tiles = Array.from({ length: columns * rows }, (_, index) =>
  projects[(index % columns + Math.floor(index / columns) * 3) % projects.length]);
const precise = (value: number) => Math.round(value * 1000) / 1000;
const wrap = (value: number, span: number) => ((value + span / 2) % span + span) % span - span / 2;

function Card({ work, onOpen }: { work: Work; onOpen: (work: Work, element: HTMLElement) => void }) {
  const [hovered, setHovered] = useState(false);
  const reduce = useReducedMotion();
  return <Link href={`/work/${work.slug}`} className={styles.card} draggable={false}
    onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }} onPointerLeave={() => setHovered(false)}
    onFocus={() => setHovered(true)} onBlur={() => setHovered(false)}
    onClick={event => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); onOpen(work, event.currentTarget); }}>
    <Image src={poster(work)} alt={`${work.client} — ${work.tag}`} fill sizes="(max-width: 767px) 60vw, 28vw" draggable={false} />
    {hovered && !reduce && <video src={heroLoop(work)} muted autoPlay playsInline loop aria-hidden />}
    <span className={styles.caption}><span><strong>{work.client}</strong><span>{work.tag}</span></span><span className={styles.category}>{work.category}<br />Motion design</span></span>
  </Link>;
}

function Tile({ index, x, y, width, height, onOpen, onFocusTile }: {
  index: number; x: ScalarSignal; y: ScalarSignal;
  width: number; height: number; onOpen: (work: Work, element: HTMLElement) => void;
  onFocusTile: (x: number, y: number) => void;
}) {
  const reduce = useReducedMotion();
  const tile = useRef<HTMLDivElement>(null);
  const col = index % columns - (columns - 1) / 2;
  const row = Math.floor(index / columns) - (rows - 1) / 2;
  const center = () => ({ x: wrap(x.get() + col * width, columns * width), y: wrap(y.get() + row * height, rows * height) });
  useEffect(() => {
    const el = tile.current;
    if (!el) return;
    const render = () => {
      const { x: cx, y: cy } = center();
      const radius = width * 5;
      // Centers and surface normals share the same sphere, so tiles recede without overlapping independently.
      gsap.set(el, {
        x: reduce ? cx : precise(radius * Math.sin(cx / radius)),
        y: reduce ? cy : precise(radius * Math.sin(cy / radius)),
        width: width - 18, height: height - 18,
        marginLeft: -(width - 18) / 2, marginTop: -(height - 18) / 2,
        rotationY: reduce ? 0 : precise(cx / radius * 180 / Math.PI),
        rotationX: reduce ? 0 : -precise(cy / radius * 180 / Math.PI),
        z: reduce ? 0 : precise(radius * (Math.cos(cx / radius) * Math.cos(cy / radius) - 1)),
        transformPerspective: radius,
      });
    };
    render();
    const offX = x.on("change", render);
    const offY = y.on("change", render);
    return () => { offX(); offY(); };
  }, [x, y, col, row, width, height, reduce]);
  return <div ref={tile} className={styles.tile}
    onFocusCapture={event => { if ((event.target as HTMLElement).matches(":focus-visible")) { const c = center(); onFocusTile(x.get() - c.x, y.get() - c.y); } }}>
    <Card work={tiles[index]} onOpen={onOpen} />
  </div>;
}

export function WorkGallery() {
  const [cell, setCell] = useState({ width: 410, height: 350 });
  const stage = useRef<HTMLDivElement>(null);
  const [domeReady, setDomeReady] = useState(false);
  const ready = useCallback(() => setDomeReady(true), []);
  const gesture = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const dragged = useRef(false);
  const spotlight = useRef({ x: .5, y: .5 });
  const x = useRef(new ScalarSignalValue()).current;
  const y = useRef(new ScalarSignalValue()).current;
  const smoothX = useRef(new ScalarSignalValue()).current;
  const smoothY = useRef(new ScalarSignalValue()).current;
  const reduce = useReducedMotion();
  const openProject = useProjectTransition();
  useEffect(() => {
    const point = { x: x.get(), y: y.get() };
    const toX = gsap.quickTo(point, "x", { duration: reduce ? 0 : .65, ease: "power3.out", onUpdate: () => smoothX.set(point.x) });
    const toY = gsap.quickTo(point, "y", { duration: reduce ? 0 : .65, ease: "power3.out", onUpdate: () => smoothY.set(point.y) });
    const offX = x.on("change", toX);
    const offY = y.on("change", toY);
    toX(x.get()); toY(y.get());
    return () => { offX(); offY(); gsap.killTweensOf(point); };
  }, [x, y, smoothX, smoothY, reduce]);
  useEffect(() => {
    const resize = () => {
      const viewport = stage.current;
      if (!viewport) return;
      const width = viewport.clientWidth < 768 ? viewport.clientWidth * .65 : viewport.clientWidth * .325;
      const height = width * 1.02;
      setCell({ width, height });
    };
    resize(); window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    getLenis()?.stop();
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      x.set(x.get() - event.deltaX * factor);
      y.set(y.get() - event.deltaY * factor);
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => { element.removeEventListener("wheel", wheel); getLenis()?.start(); };
  }, [x, y]);
  return <main className={styles.page} data-nav="dark">
    <h1 className="sr-only">Selected work</h1>
    <>
      <div ref={stage} className={styles.stage} tabIndex={0} role="region" aria-label="Draggable project gallery" aria-describedby="gallery-help"
        onKeyDown={event => {
          const delta = 150;
          if (event.key === "ArrowLeft") x.set(x.get() + delta);
          else if (event.key === "ArrowRight") x.set(x.get() - delta);
          else if (event.key === "ArrowUp") y.set(y.get() + delta);
          else if (event.key === "ArrowDown") y.set(y.get() - delta);
          else if (event.key === "Home") { x.set(0); y.set(0); }
          else return;
          event.preventDefault();
        }}
        onPointerDown={event => { if (event.button !== 0) return; dragged.current = false; gesture.current = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY }; }}
        onPointerMove={event => {
          const rect = event.currentTarget.getBoundingClientRect();
          spotlight.current = { x: (event.clientX - rect.left) / rect.width, y: 1 - (event.clientY - rect.top) / rect.height };
          const previous = gesture.current;
          if (!previous) return;
          if (Math.hypot(event.clientX - previous.startX, event.clientY - previous.startY) > 6) {
            dragged.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          if (dragged.current) { x.set(x.get() + event.clientX - previous.x); y.set(y.get() + event.clientY - previous.y); }
          previous.x = event.clientX; previous.y = event.clientY;
        }}
        onPointerUp={() => { gesture.current = null; }} onPointerCancel={() => { gesture.current = null; dragged.current = false; }}
        onClickCapture={event => { if (dragged.current) { event.preventDefault(); event.stopPropagation(); dragged.current = false; } }}>
        {!reduce && <div className={styles.surface}><DomeSurface tiles={tiles} columns={columns} rows={rows} width={cell.width} height={cell.height} x={smoothX} y={smoothY} dragging={dragged} spotlight={spotlight} onOpen={work => openProject(work)} onReady={ready} /></div>}
        {(!domeReady || reduce) && <div className={styles.world} data-flat={!!reduce}>{tiles.map((work, index) => <Tile key={`${work.slug}-${index}`} index={index} x={reduce ? x : smoothX} y={reduce ? y : smoothY} width={cell.width} height={cell.height} onOpen={openProject} onFocusTile={(nextX, nextY) => { x.set(nextX); y.set(nextY); }} />)}</div>}

      </div>
      {!reduce && <nav className={styles.keyboardProjects} aria-label="Project links">{projects.map(work => <Link key={work.slug} href={`/work/${work.slug}`}>{work.client} — {work.tag}</Link>)}</nav>}
      <footer className={styles.footer}><span id="gallery-help">Drag or scroll to explore</span></footer>
    </>
  </main>;
}
