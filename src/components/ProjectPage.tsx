"use client";

import { ProjectImage } from "./ProjectImage";
import { GridLines } from "./GridLines";
import { ProjectVideo } from "./ProjectVideo";
import { ArrowRight, Play, ChevronsRight } from "lucide-react";
import mediaSizes from "@/lib/projectMediaSizes.json";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

import type { Work } from "@/lib/work";
import { getLenis } from "@/components/SmoothScroll";
import dynamic from "next/dynamic";
import { useProjectTransition } from "./ProjectTransition";
import projectMedia from "@/lib/projectMedia.json";
import projectContent from "@/lib/projectContent.json";
import buttonStyles from "./NavLogo.module.css";
import styles from "./ProjectPage.module.css";

const FilmPlayer = dynamic(() => import("@/components/FilmPlayer").then(module => module.FilmPlayer));

const TOOL_LOGOS: [RegExp, string, string?][] = [
  [/cinema\s*4d/i, "Cinema 4D", "/images/tools/cinema4d.svg"],
  [/after\s*effects/i, "Adobe After Effects", "/images/tools/after-effects.svg"],
  [/illustrator/i, "Adobe Illustrator", "/images/tools/illustrator.svg"],
  [/premiere/i, "Adobe Premiere Pro", "/images/tools/premiere-pro.svg"],
  [/higgsfield/i, "Higgsfield", "/images/tools/higgsfield.png"],
  [/redshift/i, "Redshift", "/images/tools/redshift.svg"],
  [/houdini/i, "Houdini", "/images/tools/houdini.svg"],
  [/substance/i, "Substance Painter", "/images/tools/substance-painter.svg"],
];

/** Tools named in a project's software line, with a logo where the site has one. */
function tools(software: string) {
  return TOOL_LOGOS.filter(([pattern]) => pattern.test(software)).map(([, name, logo]) => ({ name, logo }));
}

export function ProjectPage({ work, next }: { work: Work; next: Work }) {
  const transitionToProject = useProjectTransition();
  const content: { source: string; role: string; description: string[]; software?: string } | undefined = projectContent[work.slug as keyof typeof projectContent];

  const [playing, setPlaying] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const page = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLElement>(null);
  const [seconds, setSeconds] = useState(5);

  useEffect(() => {
    const panel = preview.current;
    if (!panel || playing !== null) return;
    let timer: number | undefined;
    let remaining = 5;
    let visible = false;
    const sync = () => {
      window.clearInterval(timer);
      if (!visible) {
        remaining = 5;
        setSeconds(5);
        return;
      }
      if (document.hidden || !remaining) return;
      timer = window.setInterval(() => {
        if (document.documentElement.dataset.menu === "open") return;
        setSeconds(--remaining);
        if (remaining === 0) {
          window.clearInterval(timer);
          transitionToProject(next, panel);
        }
      }, 1000);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .99;
      sync();
    }, { threshold: .99 });
    observer.observe(panel);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [next, playing, transitionToProject]);

  const media = projectMedia[work.slug as keyof typeof projectMedia] ??
    [1,2,3,4].map(frame => "/project-stills/" + work.slug + "-" + frame + ".png");
  const play = (button: HTMLElement, source = "") => {
    opener.current = button;
    setPlaying(source);
  };
  const close = () => {
    setPlaying(null);
    opener.current?.focus({ preventScroll: true });
  };

  useGSAP(() => {
    const root = page.current!;
    const strip = track.current!;
    const lenis = getLenis();
    lenis?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event("tone:refresh"));
    const mm = gsap.matchMedia();
    mm.add("(min-width: 901px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)", () => {
      const intro = strip.firstElementChild as HTMLElement;
      const cue = root.querySelector<HTMLButtonElement>("[data-explore]")!;
      const slides = Array.from(strip.querySelectorAll<HTMLElement>("[data-slide]"));
      const nextLink = strip.lastElementChild as HTMLElement;
      const clamp = gsap.utils.clamp(0, 1);
      let travel = 0;
      let centers: number[] = [];
      const draw = () => {
        const x = Math.min(travel, Math.max(0, -root.getBoundingClientRect().top));
        const progress = clamp(x / Math.min(centers[0], innerWidth * .34));
        strip.style.transform = "translate3d(" + -x + "px,0,0)";
        intro.style.setProperty("--exit", String(progress));
        intro.inert = progress >= .97;
        cue.style.opacity = String(1 - clamp(progress * 3));
        cue.inert = progress > .33;
        slides.forEach((slide, i) => {
          const offset = (centers[i] - x) / innerWidth;
          const depth = Math.min(1, Math.abs(offset));
          slide.style.setProperty("--drift", Math.max(-1, Math.min(1, offset)) * -4 + "%");
          slide.style.setProperty("--zoom", String(1 + depth * .09));
        });
        nextLink.style.setProperty("--enter", String(clamp((travel - x) / innerWidth)));
      };
      const measure = () => {
        travel = Math.max(0, strip.scrollWidth - innerWidth);
        centers = slides.map(el => el.offsetLeft + el.offsetWidth / 2 - innerWidth / 2);
        root.style.height = (travel + innerHeight) + "px";
        getLenis()?.resize();
        draw();
      };
      let tween: gsap.core.Tween | undefined;
      const cancelSeek = () => tween?.kill();
      const seek = (x: number) => {
        cancelSeek();
        const y = window.scrollY + root.getBoundingClientRect().top + Math.max(0, Math.min(travel, x));
        const position = { y: window.scrollY };
        tween = gsap.to(position, {
          y, duration: .95, ease: "power3.inOut",
          onComplete: () => { window.scrollTo(0, y); draw(); },
          onUpdate: () => {
            const scroller = getLenis();
            if (scroller) scroller.scrollTo(position.y, { immediate: true });
            else window.scrollTo(0, position.y);
          },
        });
      };
      const explore = () => {
        const cover = slides[0];
        seek(cover.offsetLeft + (cover.offsetWidth - root.clientWidth) / 2);
      };
      const focus = (event: FocusEvent) => {
        const el = event.target as HTMLElement;
        if (!el.matches(":focus-visible")) return;
        const panel = el.closest<HTMLElement>("[data-slide]");
        if (panel) seek(centers[slides.indexOf(panel)]);
        else if (nextLink.contains(el)) seek(travel);
        else if (intro.contains(el)) seek(0);
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(strip);
      window.addEventListener("resize", measure);
      window.addEventListener("scroll", draw, { passive: true });
      window.addEventListener("wheel", cancelSeek, { passive: true });
      window.addEventListener("touchstart", cancelSeek, { passive: true });
      cue.addEventListener("click", explore);
      strip.addEventListener("focusin", focus);
      return () => {
        cancelSeek();
        window.removeEventListener("wheel", cancelSeek);
        window.removeEventListener("touchstart", cancelSeek);
        observer.disconnect();
        window.removeEventListener("resize", measure);
        window.removeEventListener("scroll", draw);
        cue.removeEventListener("click", explore);
        strip.removeEventListener("focusin", focus);
        root.style.removeProperty("height");
        strip.style.removeProperty("transform");
        intro.style.removeProperty("--exit");
        intro.inert = cue.inert = false;
        cue.style.removeProperty("opacity");
        nextLink.style.removeProperty("--enter");
        slides.forEach(el => { el.style.removeProperty("--drift"); el.style.removeProperty("--zoom"); });
      };
    });
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(strip.querySelectorAll("[data-in]"), {
        opacity: 0, y: 26, duration: .85, stagger: .085, ease: "power3.out", clearProps: "opacity,transform",
      });
    });
    return () => mm.revert();
  }, { scope: page, dependencies: [work.slug], revertOnUpdate: true });

  return <main data-project-story="" ref={page} className={styles.page + " noise-surface"} data-nav="light">
    <div className={styles.stage}>
      <GridLines cols={5} rows={4} />
      <div ref={track} className={styles.track}>
        <article className={styles.intro}>
          <div data-in><h1>{work.tag}</h1></div>
          <div className={styles.copy} data-in>
            {content?.description.length ? content.description.map((p,i) => <p key={i}>{p}</p>) :
              <p>{work.tag} — a {work.category} motion project for {work.client}.</p>}
            <button type="button" className={buttonStyles.menuButton + " " + styles.play} data-tone="light" onClick={e => play(e.currentTarget)}>
              <span className={buttonStyles.menuLabel}>Watch film</span>
              <span className={buttonStyles.menuArrow} aria-hidden="true"><Play size={16} fill="currentColor" /></span>
            </button>
          </div>
          <aside data-in>
            <h2>Client</h2><p>{work.client}</p>
            <h2>Services</h2><p>{content?.role || work.category + " Motion design"}</p>
            {content?.software && <div className={styles.tools}>{tools(content.software).map(t =>
              <img key={t.name} src={t.logo} title={t.name} alt={t.name} />)}</div>}
          </aside>
        </article>
        <button className={styles.cover} data-slide="" aria-label={"Play " + work.tag + " with sound"}
          style={{ "--ratio": work.width / work.height } as CSSProperties} onClick={e => play(e.currentTarget)}>
          <ProjectVideo work={work} cover paused={playing !== null} className={styles.media} />
        </button>
        {media.map((src, i) => {
          const size = mediaSizes[src as keyof typeof mediaSizes];
          const ratio = size ? size.width / size.height : 16/9;
          const video = src.endsWith(".mp4");
          const asset = <ProjectImage src={src} alt={work.tag + ", detail " + (i+1)} fullWidth className={styles.media} />;
          return <figure data-slide="" key={src} className={styles.slide}
            style={{ "--ratio": ratio } as CSSProperties}>
            {video ? <button onClick={e => play(e.currentTarget, src)} aria-label={"Play clip " + (i+1)}>{asset}<Play fill="white" /></button> : asset}
          </figure>;
        })}
        <section ref={preview} className={styles.next}>
          <ProjectVideo work={next} paused={playing !== null} className={styles.media} />
          <h2>{next.tag}</h2>
          <button type="button" className={styles.nextButton} onClick={() => transitionToProject(next, preview.current)}>
            Next project <span role="timer">{seconds}s</span><ArrowRight aria-hidden="true" />
          </button>
        </section>
      </div>
      <button data-explore="" className={styles.cue}>Scroll to explore <ChevronsRight size={17} /></button>
    </div>
    {playing !== null && <FilmPlayer work={work} source={playing || undefined} onClose={close} />}
  </main>;
}
