"use client";

import { useCallback, useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { getLenis } from "@/components/SmoothScroll";
import { film, poster, type Work } from "@/lib/work";

// Full-screen player with sound and native controls. Esc, the close button or a click on the backdrop closes it.
// Page scrolling pauses while it is open.
export function FilmPlayer({ work, source, onClose }: { work: Work; source?: string; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const root = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const reduce = useReducedMotion();
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (reduce || !root.current) { onClose(); return; }
    gsap.to(root.current, { autoAlpha: 0, duration: .22, ease: "power2.in", onComplete: onClose });
  }, [onClose, reduce]);
  useEffect(() => {
    if (!root.current) return;
    gsap.fromTo(root.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduce ? 0 : .3, ease: "power2.out" });
    if (content.current) gsap.fromTo(content.current, { scale: .94, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: reduce ? 0 : .45, ease: "power3.out" });
  }, [reduce]);
  useEffect(() => {
    const pauseHidden = () => { if (document.hidden) videoRef.current?.pause(); };
    document.addEventListener("visibilitychange", pauseHidden);
    return () => document.removeEventListener("visibilitychange", pauseHidden);
  }, []);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = root.current!;
    const overflow = document.documentElement.style.overflow;
    dialog.showModal();
    const lenis = getLenis();
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      dialog.close();
      document.documentElement.style.overflow = overflow;
      lenis?.start();
    };
  }, []);

  return (
    <dialog ref={root} onCancel={event => { event.preventDefault(); close(); }}
      role="dialog"
      aria-modal="true"
      aria-label={`${work.client}: ${work.tag}`}
      onClick={close}
      className="fixed inset-0 m-0 h-dvh w-screen max-h-none max-w-none border-0 p-0 open:flex flex-col bg-black text-white noise-grain"
    >
      <div className="flex items-center justify-between px-5 py-4 md:px-8">
        <p className="font-display text-[15px] font-bold uppercase tracking-[0.12em]">
          {work.client} <span className="font-light opacity-70">— {work.tag}</span>
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={close}
          className="min-h-11 shrink-0 cursor-pointer font-display text-[15px] font-bold uppercase tracking-[0.12em] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          Close ✕
        </button>
      </div>
      <div ref={content}
        className="flex min-h-0 flex-1 items-center justify-center px-5 pb-8 md:px-8"
      >
        <video
          ref={videoRef}
          src={source ?? film(work)}
          poster={source ? undefined : poster(work)}
          controls
          autoPlay
          playsInline
          onClick={(e) => e.stopPropagation()}
          className="max-h-full max-w-full bg-black"
          style={{ objectFit: "contain", aspectRatio: `${work.width} / ${work.height}` }}
        />
      </div>
    </dialog>
  );
}
