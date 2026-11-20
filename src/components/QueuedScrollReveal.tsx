"use client";

import { useEffect } from "react";

/** One shared, bounded queue keeps reveal timing consistent across responsive layouts. */
export function QueuedScrollReveal() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const registered = new Set<HTMLElement>();
    const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
    const animations = new Map<HTMLElement, Animation>();
    let next = 0;
    const finish = (el: HTMLElement) => {
      clearTimeout(timers.get(el)); timers.delete(el);
      el.dataset.revealState = "shown";
      animations.get(el)?.cancel(); animations.delete(el);
    };
    const observer = new IntersectionObserver((entries) => {
      const entering = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (!entry.isIntersecting && timers.has(el)) {
          clearTimeout(timers.get(el)); timers.delete(el);
          if (entry.boundingClientRect.bottom < 0) finish(el);
        }
      }
      for (const entry of entering) {
        const el = entry.target as HTMLElement;
        if (el.dataset.revealState === "shown" || timers.has(el) || animations.has(el)) continue;
        if (reduced.matches) { finish(el); continue; }
        const now = performance.now();
        const delay = Math.min(480, Math.max(0, next - now));
        next = now + delay + 100;
        timers.set(el, setTimeout(() => {
          timers.delete(el);
          if (!el.isConnected) return;
          const animation = el.animate([
            { opacity: 0, translate: "0 28px" },
            { opacity: 1, translate: "0 0" },
          ], { duration: 700, easing: "cubic-bezier(0.22,1,0.36,1)", fill: "both" });
          animations.set(el, animation);
          animation.onfinish = () => finish(el);
          observer.unobserve(el);
        }, delay));
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -5% 0px" });
    const register = () => {
      for (const el of registered) {
        if (!el.isConnected) { finish(el); observer.unobserve(el); registered.delete(el); }
      }
      document.querySelectorAll<HTMLElement>("[data-queued-reveal]").forEach((el) => {
        if (registered.has(el)) return;
        registered.add(el);
        el.dataset.revealState = reduced.matches ? "shown" : "pending";
        observer.observe(el);
      });
    };
    const focus = (event: FocusEvent) => {
      const el = (event.target as HTMLElement).closest<HTMLElement>("[data-queued-reveal]");
      if (el) finish(el);
    };
    const preference = () => { if (reduced.matches) registered.forEach(finish); };
    const changes = new MutationObserver(register);
    register();
    changes.observe(document.querySelector("main") ?? document.body, { childList: true, subtree: true });
    document.addEventListener("focusin", focus);
    reduced.addEventListener("change", preference);
    return () => {
      observer.disconnect(); changes.disconnect(); registered.forEach(finish);
      document.removeEventListener("focusin", focus); reduced.removeEventListener("change", preference);
    };
  }, []);
  return null;
}
