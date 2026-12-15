"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useProjectTransition } from "@/components/ProjectTransition";
import { heroLoop, poster, works } from "@/lib/work";
import styles from "./HeroSphere.module.css";

const projects = works.filter(work => work.slug !== "cartier").slice(0, 8);

const axis = THREE.MathUtils.degToRad(-22);
const caseLabel = "[ OPEN THE CASE ]";

export function HeroSphere() {
  const root = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const openProject = useProjectTransition();
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!root.current) return;
    const host = root.current;
    const cards = Array.from(host.querySelectorAll("button"));
    // Render the two halves on opposite sides of the HTML title.
    const canvases = Array.from(host.querySelectorAll("canvas"));
    const contexts = canvases.map(canvas => canvas.getContext("webgl2", { alpha: true, antialias: true }));
    const renderers = contexts.every(context => context !== null)
      ? contexts.map((context, i) => new THREE.WebGLRenderer({ canvas: canvases[i], context: context!, alpha: true }))
      : [];
    for (const renderer of renderers) renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
    camera.position.z = 10;
    const geometry = new THREE.PlaneGeometry(1, 9 / 16);
    let width = 0, height = 0, base = 1, phase = 0, frame = 0, last = 0;
    let visible = false;
    const events = new AbortController();
    const { signal } = events;
    const label = cursor.current!;
    function showLabel(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const x = Math.min(event.clientX + 16, window.innerWidth - label.offsetWidth - 8);
      const y = Math.min(event.clientY + 16, window.innerHeight - label.offsetHeight - 8);
      label.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      label.dataset.visible = "true";
    }
    function hideLabel() {
      label.dataset.visible = "false";
    }
    window.addEventListener("blur", hideLabel, { signal });
    window.addEventListener("scroll", hideLabel, { passive: true, signal });

    function schedule() {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
    }

    // Keep the buttons in sync with the planes for native focus, clicks and the
    // project transition. The HTML media also covers loading and WebGL fallback.
    const items = cards.map(card => {
      card.addEventListener("pointerenter", showLabel, { signal });
      card.addEventListener("pointermove", showLabel, { signal });
      card.addEventListener("pointerleave", hideLabel, { signal });
      card.addEventListener("pointercancel", hideLabel, { signal });
      card.addEventListener("click", hideLabel, { signal });
      const image = card.querySelector("img")!;
      const video = card.querySelector("video")!;
      const still = new THREE.Texture(image);
      still.colorSpace = THREE.SRGBColorSpace;
      const film = new THREE.VideoTexture(video);
      film.colorSpace = THREE.SRGBColorSpace;
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
        map: still, transparent: true, depthWrite: false, toneMapped: false,
      }));
      scene.add(mesh);
      const loaded = () => { still.needsUpdate = true; schedule(); };
      if (image.complete && image.naturalWidth) loaded();
      else image.addEventListener("load", loaded, { signal });
      video.addEventListener("loadeddata", schedule, { signal });
      for (const event of ["pointerenter", "pointerleave", "focus", "blur"]) {
        card.addEventListener(event, schedule, { signal });
      }
      return { card, image, video, mesh, still, film, playing: false, emphasis: 0 };
    });

    function draw(now: number) {
      frame = 0;
      const dt = last ? Math.min((now - last) / 1000, .05) : 0;
      last = now;
      const focused = host.querySelector("button:focus-visible");
      const selected = focused ?? host.querySelector("button:hover");
      if (!reduce && !focused) phase += dt * .32;
      const radius = Math.min(width * .38, height * .72);
      const useGL = renderers.length === 2 && !contexts.some(context => context?.isContextLost());
      items.forEach((item, i) => {
        const { card, image, video, mesh, still, film } = item;
        const angle = phase + i * Math.PI * 2 / items.length;
        const depth = .5 + .5 * Math.cos(angle);
        const along = Math.sin(angle) * radius;
        const across = Math.cos(angle) * height * .075;
        const x = along * Math.cos(axis) - across * Math.sin(axis);
        const y = along * Math.sin(axis) + across * Math.cos(axis);
        const front = depth > .52;
        const active = selected === card;
        item.emphasis = reduce ? Number(active) : THREE.MathUtils.damp(item.emphasis, Number(active), 14, dt);
        const size = base * (.42 + depth * .58) * (1 + item.emphasis * .08);
        const opacity = THREE.MathUtils.lerp(.65 + depth * .35, 1, item.emphasis);
        const order = active ? 110 : Math.round(depth * 100);
        card.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${size / base})`;
        card.style.zIndex = String((front ? 61 : 11) + Math.round(order / 5));
        mesh.layers.set(front ? 1 : 0);
        const play = !reduce && (active || depth > .5);
        if (play !== item.playing) {
          item.playing = play;
          if (play) {
            if (!video.hasAttribute("src")) video.src = video.dataset.src!;
            video.play().catch(() => {});
          } else video.pause();
        }
        const hasFrame = video.readyState >= 2;
        mesh.visible = !!useGL && (hasFrame || image.naturalWidth > 0);
        mesh.material.map = hasFrame ? film : still;
        mesh.material.opacity = opacity;
        mesh.position.set(x, -y, depth);
        mesh.scale.set(size, size, 1);
        mesh.renderOrder = order;
        card.style.opacity = String(opacity);
        image.style.opacity = mesh.visible || hasFrame ? "0" : "1";
        video.style.opacity = mesh.visible || !hasFrame ? "0" : "1";
      });
      if (useGL) {
        renderers.forEach((renderer, layer) => {
          camera.layers.set(layer);
          renderer.render(scene, camera);
        });
      }
      if (!reduce) schedule();
    }

    function resize() {
      width = host.clientWidth;
      height = host.clientHeight;
      base = Math.min(260, Math.max(120, width * .19));
      cards.forEach(card => { card.style.width = base + "px"; });
      Object.assign(camera, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 });
      camera.updateProjectionMatrix();
      for (const renderer of renderers) renderer.setSize(width, height, false);
      schedule();
    }
    function sync() {
      if (visible && !document.hidden) return schedule();
      cancelAnimationFrame(frame);
      frame = last = 0;
      items.forEach(item => { item.video.pause(); item.playing = false; });
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(host);
    const bounds = new ResizeObserver(resize);
    bounds.observe(host);
    resize();
    document.addEventListener("visibilitychange", sync, { signal });
    for (const canvas of canvases) {
      canvas.addEventListener("webglcontextlost", schedule, { signal });
      canvas.addEventListener("webglcontextrestored", schedule, { signal });
    }
    return () => {
      events.abort();
      observer.disconnect();
      bounds.disconnect();
      cancelAnimationFrame(frame);
      items.forEach(({ video, film, still, mesh }) => {
        video.pause();
        film.dispose();
        still.dispose();
        mesh.material.dispose();
      });
      geometry.dispose();
      for (const renderer of renderers) renderer.dispose();
    };
  }, [reduce]);

  return (
    <div ref={root} role="region" aria-label="Selected projects" aria-roledescription="carousel"
      className="absolute inset-x-0 top-[8%] h-[84%] select-none touch-pan-y">
      <canvas aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full" />
      <canvas aria-hidden className="pointer-events-none absolute inset-0 z-[60] size-full" />
      <div ref={cursor} aria-hidden className={styles.caseLabel} data-label={caseLabel}>{caseLabel}</div>
      {projects.map(work => (
        <button key={work.slug} type="button" aria-label={`Open ${work.client}: ${work.tag}`}
          className="absolute left-1/2 top-1/2 aspect-video cursor-pointer opacity-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          onClick={event => openProject(work, event.currentTarget)}
          onKeyDown={event => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            const buttons = root.current!.querySelectorAll("button");
            const index = projects.indexOf(work) + (event.key === "ArrowRight" ? 1 : -1);
            buttons[(index + buttons.length) % buttons.length].focus({ preventScroll: true });
          }}>
          <video muted loop playsInline preload="none" data-src={heroLoop(work)} className="pointer-events-none absolute inset-0 size-full object-cover" />
          <img src={poster(work)} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full object-cover" />
        </button>
      ))}
    </div>
  );
}
