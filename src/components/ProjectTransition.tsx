"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { poster, preview, type Work } from "@/lib/work";
import { getLenis } from "./SmoothScroll";

type Origin = { top: number; left: number; width: number; height: number };
type Transition = (work: Work, element?: HTMLElement | null) => void;
const TransitionContext = createContext<Transition>(() => {});
export const useProjectTransition = () => useContext(TransitionContext);
const OPEN_DURATION = .72;
const SETTLE_DURATION = .68;
const EASE = [.65, 0, .35, 1] as const;

/** Expand the selected media, then settle it into the case's opening banner. */
export function ProjectTransition({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [project, setProject] = useState<Work | null>(null);
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [arrived, setArrived] = useState<(Origin & { borderRadius: number }) | null>(null);
  const sourceTime = useRef(0);
  const transitionVideo = useRef<HTMLVideoElement>(null);
  const pending = useRef(false);
  const destination = useRef("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finish = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setProject(null);
    pending.current = false;
    getLenis()?.start();
  }, []);
  useEffect(() => () => { timers.current.forEach(clearTimeout); getLenis()?.start(); }, []);
  useEffect(() => {
    if (pending.current && pathname === destination.current) {
      getLenis()?.scrollTo(0, { immediate: true, force: true });
      window.scrollTo(0, 0);
      const target = document.querySelector<HTMLElement>("video[data-project-cover]")?.parentElement;
      if (!target) { finish(); return; }
      const { top, left, width, height } = target.getBoundingClientRect();
      setArrived({ top, left, width, height, borderRadius: parseFloat(getComputedStyle(target).borderRadius) || 0 });
      timers.current.push(setTimeout(() => {
        const cover = document.querySelector<HTMLVideoElement>("video[data-project-cover]");
        const overlay = transitionVideo.current;
        if (cover && overlay && cover.readyState >= 1) {
          const reveal = () => { cover.removeEventListener("seeked", reveal); finish(); };
          cover.addEventListener("seeked", reveal, { once: true });
          cover.currentTime = overlay.currentTime;
          cover.play().catch(() => {});
          timers.current.push(setTimeout(reveal, 400));
        } else finish();
      }, SETTLE_DURATION * 1000));
    }
  }, [pathname, finish]);
  const go = useCallback<Transition>((work, element) => {
    if (pending.current) return;
    const href = `/work/${work.slug}`;
    if (reduce) { router.push(href); return; }
    const media = element?.querySelector('video, img');
    const rect = (media || element)?.getBoundingClientRect();
    sourceTime.current = media instanceof HTMLVideoElement ? media.currentTime : 0;
    setOrigin(rect && rect.width > 0 ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height } : { top: innerHeight * .25, left: innerWidth * .25, width: innerWidth * .5, height: innerHeight * .5 });
    setArrived(null);
    pending.current = true;
    destination.current = href;
    router.prefetch(href);
    getLenis()?.stop();
    setProject(work);
    timers.current.push(setTimeout(() => router.push(href), OPEN_DURATION * 1000));
    timers.current.push(setTimeout(finish, 8000));
  }, [reduce, router, finish]);
  return <TransitionContext.Provider value={go}>
    {children}
    <AnimatePresence>
      {project && <motion.div key="project-transition" aria-hidden style={{ position: "fixed", inset: 0, zIndex: 220, pointerEvents: "all" }} exit={{ opacity: 0 }} transition={{ duration: .2 }}>
        <motion.div style={{ position: "absolute", inset: 0, background: "var(--color-bone)" }} initial={{ opacity: 0 }} animate={{ opacity: arrived ? 0 : 1 }} transition={{ duration: arrived ? .65 : .35 }} />
        <motion.div style={{ position: "absolute", overflow: "hidden", background: "var(--color-bone)" }} initial={origin || undefined} animate={arrived ?? { top: 0, left: 0, width: "100vw", height: "100svh", borderRadius: 0 }} transition={{ duration: arrived ? SETTLE_DURATION : OPEN_DURATION, ease: EASE }}>
          <video ref={transitionVideo} src={preview(project)} poster={poster(project)} muted autoPlay loop playsInline onLoadedMetadata={event => { event.currentTarget.currentTime = sourceTime.current; event.currentTarget.play().catch(() => {}); }} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </motion.div>
      </motion.div>}
    </AnimatePresence>
  </TransitionContext.Provider>;
}
