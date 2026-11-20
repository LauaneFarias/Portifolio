"use client";

import { motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { getLenis } from "@/components/SmoothScroll";
import { film, poster, type Work } from "@/lib/work";

// Full-screen player with sound and native controls. Esc, the close button or a click on the backdrop closes it.
// Page scrolling pauses while it is open.
export function FilmPlayer({ work, onClose }: { work: Work; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const pauseHidden = () => { if (document.hidden) videoRef.current?.pause(); };
    document.addEventListener("visibilitychange", pauseHidden);
    return () => document.removeEventListener("visibilitychange", pauseHidden);
  }, []);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const lenis = getLenis();
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      lenis?.start();
    };
  }, [onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${work.client}: ${work.tag}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      onClick={onClose}
      className="fixed inset-0 z-[300] flex flex-col bg-black/95 text-bone"
    >
      <div className="flex items-center justify-between px-5 py-4 md:px-8">
        <p className="font-display text-[15px] font-bold uppercase tracking-[0.12em]">
          {work.client} <span className="font-light opacity-70">— {work.tag}</span>
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="cursor-pointer font-display text-[15px] font-bold uppercase tracking-[0.12em] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          Close ✕
        </button>
      </div>
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex min-h-0 flex-1 items-center justify-center px-5 pb-8 md:px-8"
      >
        <video
          ref={videoRef}
          src={film(work)}
          poster={poster(work)}
          controls
          autoPlay
          playsInline
          onClick={(e) => e.stopPropagation()}
          className="max-h-full max-w-full bg-black"
          style={{ objectFit: "contain", aspectRatio: `${work.width} / ${work.height}` }}
        />
      </motion.div>
    </motion.div>
  );
}
