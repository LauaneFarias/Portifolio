"use client";

import { useEffect, useRef } from "react";
import { heroLoop, poster, preview, type Work } from "@/lib/work";

/** Attach sources near the viewport; decode/play only visible, active previews. */
export function ProjectVideo({ work, className, paused = false, cover = false }: {
  work: Work; className: string; paused?: boolean; cover?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false;
    let near = cover;
    let disposed = false;
    const sync = () => {
      const allowed = !reduced.matches && !connection?.saveData;
      if (near && allowed && !video.getAttribute("src")) {
        video.src = matchMedia("(max-width: 767px)").matches ? heroLoop(work) : preview(work);
        video.load();
      }
      if (visible && allowed && !paused && !document.hidden) {
        video.play().then(() => {
          if (disposed || !visible || document.hidden || paused || reduced.matches) video.pause();
        }).catch(() => {});
      } else video.pause();
    };
    const preload = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { near = true; sync(); preload.disconnect(); }
    }, { rootMargin: "300px" });
    const playback = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: 0 });
    preload.observe(video);
    playback.observe(video);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    video.addEventListener("loadeddata", sync);
    sync();
    return () => {
      disposed = true;
      preload.disconnect(); playback.disconnect(); video.pause();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
      video.removeEventListener("loadeddata", sync);
    };
  }, [work, paused, cover]);
  return <video ref={ref} data-project-cover={cover ? work.slug : undefined} poster={poster(work)}
    width={work.width} height={work.height} preload="none" muted loop playsInline className={className} />;
}
