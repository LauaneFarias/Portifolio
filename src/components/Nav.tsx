"use client";

import Link from "next/link";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import styles from "./NavLogo.module.css";
import { useIntroDone } from "@/components/Intro";
import { useEffect, useRef, useState } from "react";
import { useSectionTone } from "@/hooks/useSectionTone";
import { getLenis } from "@/components/SmoothScroll";
import { navLinks, site } from "@/lib/site";
import { cn, u } from "@/lib/utils";

// Point the nav samples for the tone of the section underneath: middle of the bar.
const navPoint = (): [number, number] => [window.innerWidth / 2, 48];
const wordmarkPoint = (): [number, number] => [64, 48];
const menuPoint = (): [number, number] => [window.innerWidth - 64, 48];

// Smooth-scrolls to a section. Panels in the horizontal track sit sideways, so for those scroll to the point
// where the track shows them.
export function scrollToSection(href: string) {
  const target = document.querySelector<HTMLElement>(href);
  if (!target) return false;
  {
    const stop = target.closest<HTMLElement>("[data-hscroll-stop]");
    const track = stop?.closest<HTMLElement>('[data-hscroll="on"]');
    const dest = stop && track
      ? track.getBoundingClientRect().top + window.scrollY + Number(stop.dataset.hscrollStop) * (track.offsetHeight - window.innerHeight)
      : target;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(dest, { duration: 1.4 });
    else if (typeof dest === "number") window.scrollTo({ top: dest, behavior: "smooth" });
    else dest.scrollIntoView({ behavior: "smooth" });
  }
  return true;
}

export function goTo(href: string) {
  return (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (document.querySelector(href)) e.preventDefault();
    scrollToSection(href);
  };
}

function useHideOnScroll() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const update = () => {
      const y = window.scrollY;
      if (y <= 80 || document.querySelector("[data-project-story]")) { setHidden(false); last = y; return; }
      const delta = y - last;
      if (Math.abs(delta) < 6) return;
      setHidden(delta > 0 && y > 160);
      last = y;
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return hidden;
}

export function Nav() {
  const hidden = useHideOnScroll();
  const introDone = useIntroDone();
  const tone = useSectionTone(navPoint);
  const light = tone === "light";
  const wordmarkLight = useSectionTone(wordmarkPoint) === "light";
  const menuLight = useSectionTone(menuPoint) === "light";
  const reduce = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const menuPanel = useRef<HTMLUListElement>(null);
  useGSAP(() => {
    if (!mark.current) return;
    if (reduce) { gsap.set(mark.current, { rotationY: 0, rotationX: 0 }); return; }
    const trigger = ScrollTrigger.create({ trigger: document.documentElement, start: "top top", end: "bottom bottom", onUpdate: self => gsap.set(mark.current, { rotationY: self.scroll() * .22, rotationX: -8, transformPerspective: 500 }) });
    return () => trigger.kill();
  }, { dependencies: [reduce] });
  useGSAP(() => {
    if (!menuOpen || !menuPanel.current) return;
    gsap.fromTo(menuPanel.current, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: reduce ? 0 : .2, ease: "power2.out" });
  }, { scope: menu, dependencies: [menuOpen, reduce], revertOnUpdate: true });
  useEffect(() => {
    if (!menuOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenuOpen(false); menuButton.current?.focus(); }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("keydown", escape); };
  }, [menuOpen]);
  return (
    <>
    <Link href="/#top" aria-label={`${site.name} home`} onClick={goTo("#top")} className={styles.logo} style={{ visibility: introDone ? "visible" : "hidden" }} data-tone={light ? "light" : "dark"}>
      <span ref={mark} aria-hidden className={styles.solid}>
        {Array.from({ length: 11 }, (_, index) => <span key={index} className={styles.layer} data-face={index === 0 || index === 10} style={{ transform: `translateZ(${(index - 5) * 0.35}px)` }} />)}
      </span>
    </Link>
    <header data-nav-visible={!hidden || menuOpen} className={cn("pointer-events-none fixed inset-x-0 top-0 z-50 transition-[color,translate] duration-500 ease-out motion-reduce:transition-none [&_a]:pointer-events-auto", light ? "text-white" : "text-black", hidden && !menuOpen && "-translate-y-full focus-within:translate-y-0")}>
      <nav aria-label="Main" className="grid grid-cols-[1fr_auto_1fr] items-center" style={{ padding: `max(14px, ${u(24)}) max(16px, ${u(25)})` }}>
        <Link href="/#top" onClick={goTo("#top")} className={cn("justify-self-start font-wordmark uppercase leading-none focus-visible:outline-2 focus-visible:outline-offset-4", wordmarkLight ? "text-white" : "text-black")} style={{ fontSize: `max(20px, ${u(30)})` }}>
          <span>{site.name}</span>
        </Link>
        <span aria-hidden className={styles.placeholder} />
        <div ref={menu} className={cn("pointer-events-auto relative flex items-center gap-3 justify-self-end", menuLight ? "text-white" : "text-black")} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setMenuOpen(false); }}>
          <button ref={menuButton} type="button" aria-expanded={menuOpen} aria-controls="main-navigation-links" onClick={() => setMenuOpen(open => !open)} className={styles.menuButton} data-tone={menuLight ? "light" : "dark"}>
            <span className={styles.menuLabel}>{menuOpen ? "Close" : "Menu"}</span>
            <span aria-hidden className={styles.menuArrow}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={menuOpen ? "M6 6l12 12M18 6 6 18" : "M6 18 18 6M6 6h12v12"} /></svg>
            </span>
          </button>
          {menuOpen && <ul ref={menuPanel} id="main-navigation-links" className={styles.menuPanel}>
            {navLinks.map(link => <li key={link.href} className={styles.menuItem}>
              <Link href={link.href.startsWith("#") ? `/${link.href}` : link.href} onClick={event => { setMenuOpen(false); if (link.href.startsWith("#")) goTo(link.href)(event); }} className={styles.menuLink}>
                <span>{link.label}</span>
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 12h16m-6-6 6 6-6 6" /></svg>
              </Link>
            </li>)}
          </ul>}
        </div>
      </nav>
    </header>
    </>
  );
}
