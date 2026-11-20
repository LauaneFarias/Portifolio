"use client";

import { GridLines } from "@/components/GridLines";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useScroll,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "framer-motion";
import Image from "next/image";
import buttonStyles from "@/components/NavLogo.module.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/lib/site";
import { getLenis } from "@/components/SmoothScroll";
import { u } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

// Contact-card stage sizes are Figma pixels scaled by --c (fits the 647px card on any screen),
// positioned from the frame centre (720, 450).
const c = (n: number) => `calc(var(--c) * ${n})`;
const cf = (n: number, min: number) => `max(${min}px, ${c(n)})`;

const refreshTone = () => window.dispatchEvent(new Event("tone:refresh"));

/** Click or tap the contact scene to open the card. The ring follows the mouse. */
function ContactTarget({
  progress,
  shown,
  onDone,
  buttonRef,
}: {
  progress: MotionValue<number>;
  shown: MotionValue<number>;
  onDone: () => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const [fine, setFine] = useState(false);
  const [hovering, setHovering] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 500, damping: 40, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 500, damping: 40, mass: 0.4 });
  const scale = useTransform(shown, [0, 1], [0.6, 1]);
  useEffect(() => setFine(window.matchMedia("(hover: hover) and (pointer: fine)").matches), []);

  const move = (e: React.PointerEvent<HTMLElement>, jump = false) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
    if (jump) {
      sx.jump(x.get());
      sy.jump(y.get());
    }
  };
  const follow = fine && hovering;
  const visible = true;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Get in touch — open contact details"
        onPointerEnter={(e) => {
          move(e, true);
          setHovering(true);
        }}
        onPointerMove={(e) => move(e)}
        onPointerLeave={() => {
          setHovering(false);
        }}
        onClick={onDone}
        onContextMenu={(e) => e.preventDefault()}
        className="absolute inset-0 z-10 cursor-pointer touch-pan-y select-none focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-white [@media(hover:hover)_and_(pointer:fine)]:cursor-none"
      />

      {/* The ring: follows the cursor, or rests on the fingertips */}
      <motion.div
        aria-hidden
        style={follow ? { left: 0, top: 0, x: sx, y: sy } : { left: "var(--rx)", top: "var(--ry)", x: 0, y: 0 }}
        className={`pointer-events-none absolute z-10 transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
      >
        <motion.div
          style={{ opacity: shown, scale, width: `max(96px, ${u(130)})`, height: `max(96px, ${u(130)})` }}
          className="grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
        >
          <span className="animate-hold-pulse absolute inset-0 rounded-full border border-white/50" />
          <Image src="/v1/ring.svg" alt="" width={150} height={150} className="absolute inset-0 size-full" />
          <svg viewBox="0 0 150 150" className="absolute inset-0 size-full -rotate-90">
            <motion.circle cx="75" cy="75" r="74" fill="none" stroke="white" strokeWidth="3" style={{ pathLength: progress }} />
          </svg>
          <span className="relative whitespace-nowrap text-center font-sans font-medium tracking-normal text-white" style={{ fontSize: `clamp(12px, 1.1vw, 16px)` }}>
            Get in touch
          </span>
          <span className="absolute top-full mt-3 whitespace-nowrap font-sans text-[11px] text-white">Click to contact</span>
        </motion.div>
      </motion.div>
    </>
  );
}

/** Copy feedback keeps the email's width stable while the labels slide vertically. */
function CopyEmail({ email }: { email: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduce = useReducedMotion();
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const copyEmail = async () => {
    if (timer.current) clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
    timer.current = setTimeout(() => setStatus("idle"), 2200);
  };
  return (
    <>
      <button
        type="button"
        onClick={copyEmail}
        aria-label={`Copy ${email} to clipboard`}
        className="relative inline-block cursor-pointer overflow-hidden text-left font-extralight underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt"
      >
        <span className="invisible block first-letter:uppercase" aria-hidden>{email}</span>
        <motion.span
          aria-hidden
          animate={{ y: status === "idle" ? "0%" : "-100%", opacity: status === "idle" ? 1 : 0 }}
          transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
          className="absolute inset-0 block first-letter:uppercase"
        >{email}</motion.span>
        <motion.span
          aria-hidden
          animate={{ y: status === "idle" ? "100%" : "0%", opacity: status === "idle" ? 0 : 1 }}
          transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
          className="absolute inset-0 block font-light"
        >{status === "error" ? "Try again" : "Copied!"}</motion.span>
      </button>
      <span role="status" className="sr-only">{status === "copied" ? `${email} copied to clipboard` : status === "error" ? "Could not copy email. Please try again." : ""}</span>
    </>
  );
}

/** Contact modal in the top layer, with the live footer visible through a blurred backdrop. */
function ContactCard({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const dialog = dialogRef.current;
    const overflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    getLenis()?.stop();
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
      getLenis()?.start();
    };
  }, [onClose]);


  return (
    <motion.dialog
      ref={dialogRef}
      aria-label="Contact details"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.35 }}
      className="contact-dialog fixed inset-0 m-0 h-svh max-h-none w-screen max-w-none overflow-hidden border-0 bg-transparent p-0 text-cobalt [--c:min(1.35px,calc((100vw-40px)/820),calc((100svh-64px)/640))]"
    >
      <button type="button" tabIndex={-1} aria-label="Close contact details" onClick={onClose} className="absolute inset-0 cursor-default bg-navy/20 backdrop-blur-[14px]" />
      <div className="absolute left-1/2 top-1/2 size-0">
        <div aria-hidden className="pointer-events-none absolute z-[5]" style={{ left: c(250), top: c(40), width: c(235), height: c(334) }}>
          <img src="/images/hand-red.png" alt="" width={360} height={512} loading="eager" className="block size-full -scale-x-100 object-contain" />
        </div>
        <motion.div
          initial={reduce ? false : { scale: 0.7, opacity: 0, y: 40 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={reduce ? undefined : { scale: 0.85, opacity: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: EASE }}
          className="absolute z-10 bg-bone font-display text-cobalt shadow-[0_32px_100px_rgb(0_0_0/0.25)]"
          style={{ left: c(-323), top: c(-228), width: c(647), height: c(457) }}
        >
          <h2 className="absolute font-semibold uppercase leading-[0.9] tracking-[0.16em]" style={{ left: c(25), top: c(31), fontSize: cf(60, 30) }}>
            Available
            <br />
            worldwide
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close contact details"
            className="absolute grid size-11 cursor-pointer place-items-center rounded-sm transition-transform duration-300 hover:rotate-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt"
            style={{ right: c(20), top: c(20) }}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>

          <p className="absolute font-medium leading-[1.12]" style={{ left: `calc(${c(236)} - 20px)`, top: c(175), fontSize: cf(24, 12) }}>
            Based in Dubai
            <br />
            United Arab Emirates
            <br />
            From Brazil
          </p>

          <dl className="absolute space-y-[1em] leading-[1.12]" style={{ left: c(442), right: c(25), top: c(175), fontSize: cf(24, 12) }}>
            {[
              ["Projects & opportunities", site.businessEmail],
              ["General", site.email],
            ].map(([label, email]) => (
              <div key={label}>
                <dt className="font-medium uppercase leading-[1.2]" style={{ fontSize: cf(18, 10) }}>{label}</dt>
                <dd style={{ marginTop: c(7) }}>
                  <CopyEmail email={email} />
                </dd>
              </div>
            ))}
          </dl>

          <div className="absolute grid grid-cols-2 gap-2 font-sans" style={{ left: `calc(${c(236)} - 20px)`, right: c(25), top: c(320) }}>
            <a href={`mailto:${site.businessEmail}`} className={`${buttonStyles.menuButton} ${buttonStyles.contactButton}`}>
              <span className={buttonStyles.menuLabel}>Get in touch</span>
              <span aria-hidden className={buttonStyles.menuArrow}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 18 18 6M6 6h12v12" /></svg></span>
            </a>
            <button type="button" disabled title="CV coming soon" className={`${buttonStyles.menuButton} ${buttonStyles.contactButton}`}>
              <span className={buttonStyles.menuLabel}>View CV <span className="sr-only">— coming soon</span></span>
              <span aria-hidden className={buttonStyles.menuArrow}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 18 18 6M6 6h12v12" /></svg></span>
            </button>
          </div>

          <Image unoptimized loading="eager" src="/v1/mark.svg" alt="" width={83} height={101} className="absolute" style={{ left: c(25), top: c(326), width: c(83), height: c(101) }} />

          <ul className="absolute flex items-center gap-3" style={{ left: `calc(${c(236)} - 20px)`, top: c(393), fontSize: cf(22, 12) }}>
            {site.socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} aria-label={s.label} title={s.label} className="grid size-9 place-items-center transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt">
                  {s.label === "LinkedIn" ? (
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M20.45 2H3.55C2.69 2 2 2.68 2 3.52v16.96c0 .84.69 1.52 1.55 1.52h16.9c.86 0 1.55-.68 1.55-1.52V3.52c0-.84-.69-1.52-1.55-1.52ZM7.93 18.75H4.98V9.2h2.95v9.55ZM6.45 7.9a1.71 1.71 0 1 1 0-3.42 1.71 1.71 0 0 1 0 3.42Zm12.3 10.85H15.8V14.1c0-1.11-.02-2.54-1.55-2.54-1.55 0-1.79 1.21-1.79 2.46v4.73H9.51V9.2h2.83v1.3h.04c.39-.74 1.36-1.53 2.79-1.53 2.99 0 3.58 1.97 3.58 4.53v5.25Z" />
                    </svg>
                  ) : s.label === "Instagram" ? (
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                    </svg>
                  ) : (
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M23.98 6.42c-.1 2.34-1.73 5.55-4.9 9.62-3.27 4.25-6.03 6.38-8.3 6.38-1.4 0-2.59-1.3-3.56-3.89L3.96 7.84C2.88 5.25 1.73 5.07.5 7.32L0 6.68c1.4-1.23 2.8-2.47 4.18-3.7C6.07 1.36 7.5 1.24 8.46 2.64c.62.88 1.05 2.44 1.3 4.69.42 3.34.87 5.41 1.36 6.21.53 1.22 1.1 1.83 1.72 1.83.49 0 1.22-.79 2.2-2.38.98-1.59 1.5-2.8 1.57-3.64.14-1.4-.38-2.1-1.57-2.1-.56 0-1.13.13-1.72.38 1.14-3.73 3.31-5.54 6.52-5.42 2.38.07 3.75 1.48 4.14 4.21Z" />
                    </svg>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </motion.div>
        <div aria-hidden className="pointer-events-none absolute z-20" style={{ left: c(-470), top: c(130), width: c(260), height: c(260) }}>
          <img src="/images/hand-horns.png" alt="" width={1200} height={1200} loading="eager" className="block size-full object-contain" />
        </div>
      </div>
    </motion.dialog>
  );
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function Contact({ overlap = true, headline = "Our first creative touch\nOn a click of distance" }: { overlap?: boolean; headline?: string }) {
  const [open, setOpen] = useState(false);
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const holdRef = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const hold = useMotionValue(0);
  const { scrollYProgress: revealProgress } = useScroll({ target: section, offset: overlap ? ["start start", "end end"] : ["start end", "start start"] });
  const circleReveal = useTransform(revealProgress, progress => {
    const edge = 101 - progress * 102;
    const curve = 36 * Math.sin(Math.PI * progress);
    const points = Array.from({ length: 33 }, (_, index) => {
      const x = index / 32;
      return `${x * 100}% ${edge - curve * 4 * x * (1 - x)}%`;
    });
    return `polygon(${points.join(",")},100% 100%,0% 100%)`;
  });

  // Arrival: when the footer comes into view the hands reach in from opposite corners, then the copy and the ring
  // appear. Plays on a timer inside the footer's own height (no extra scrolling) and replays each time it re-enters.
  const t = useMotionValue(reduce ? 1 : 0);
  useEffect(() => {
    const el = section.current;
    if (!el || reduce) return;
    let run: AnimationPlaybackControls | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        run?.stop();
        if (e.intersectionRatio >= 0.35) run = animate(t, 1, { duration: 2.4 * (1 - t.get()), ease: "linear" });
        else if (!e.isIntersecting) t.set(0);
      },
      { threshold: [0, 0.35] },
    );
    io.observe(el);
    return () => {
      run?.stop();
      io.disconnect();
    };
  }, [reduce, t]);
  const entry = useTransform(t, (v) => easeOut(clamp(v / 0.65)));
  const copy = useTransform(t, (v) => clamp((v - 0.4) / 0.3));
  const shown = useTransform(() => clamp((t.get() - 0.65) / 0.25) * (reduce ? 1 : clamp((revealProgress.get() - 0.75) / 0.25)));

  const reachX = useTransform([entry, hold], ([e, h]: number[]) => `${(1 - e) * -55 + h * 4}%`);
  const reachY = useTransform([entry, hold], ([e, h]: number[]) => `${(1 - e) * 8 - h * 2}%`);
  const meetX = useTransform([entry, hold], ([e, h]: number[]) => `${(1 - e) * 55 - h * 4}%`);
  const meetY = useTransform([entry, hold], ([e, h]: number[]) => `${(1 - e) * -8 + h * 2}%`);
  const glow = useTransform(hold, [0, 1], [0, 1]);
  const dim = useTransform(hold, [0, 1], [0, 0.45]);

  // Open the floating contact card after the fingertip spark
  const show = useCallback(() => {
    setOpen(true);
    animate(hold, 0, { duration: 0.8, delay: 0.6 });
  }, [hold]);
  // On activation, the fingertips meet and a spark introduces the contact card.
  const spark = useMotionValue(0);
  const sparkScale = useTransform(spark, [0, 1], [0.2, 3.2]);
  const sparkOpacity = useTransform(spark, [0, 0.2, 1], [0, 1, 0]);
  const busy = useRef(false);
  const touch = useCallback(async () => {
    if (busy.current || (!reduce && revealProgress.get() < 0.9)) return;
    busy.current = true;
    if (hold.get() < 1) await animate(hold, 1, { duration: reduce ? 0 : 0.3, ease: "easeIn" });
    await animate(spark, 1, { duration: reduce ? 0.01 : 0.6, ease: "easeOut" });
    spark.set(0);
    show();
    busy.current = false;
  }, [hold, spark, show, reduce, revealProgress]);
  const hide = useCallback(() => {
    setOpen(false);
    holdRef.current?.focus({ preventScroll: true });
  }, []);

  const label = "clamp(18px, 1.7vw, 26px)";
  const small = { fontSize: "clamp(14px, 1.1vw, 16px)", lineHeight: 1.35 };

  return (
    <section id="contact" ref={section} className={`relative ${overlap ? "-mt-[100svh] h-[200svh]" : "mt-0 h-svh min-h-[640px]"} text-white motion-reduce:mt-0 motion-reduce:h-auto`}>
      <motion.div
        ref={stage}
        data-nav="dark"
        style={{ clipPath: reduce ? "none" : circleReveal }}
        className="sticky top-0 h-svh min-h-[640px] overflow-hidden bg-cobalt [--rx:59.8%] [--ry:44.5%]"
      >
        <GridLines absolute />

        {/* Holding darkens the scene and lights an ember glow between the fingertips */}
        <motion.div aria-hidden style={{ opacity: dim }} className="absolute inset-0 bg-navy" />
        <motion.div
          aria-hidden
          style={{ opacity: glow, background: "radial-gradient(circle at var(--rx) var(--ry), rgb(255 110 40 / 0.55), rgb(255 80 20 / 0.12) 22%, transparent 45%)" }}
          className="absolute inset-0"
        />

        {/* Spark where the fingertips meet */}
        <motion.div
          aria-hidden
          style={{ left: "var(--rx)", top: "var(--ry)", scale: sparkScale, opacity: sparkOpacity, width: `max(80px, ${u(120)})`, height: `max(80px, ${u(120)})` }}
          className="pointer-events-none absolute z-[5] -ml-[max(40px,calc(var(--u)*60))] -mt-[max(40px,calc(var(--u)*60))] rounded-full bg-[radial-gradient(circle,rgb(255_255_255)_0%,rgb(255_170_110/0.8)_25%,rgb(255_90_30/0.25)_55%,transparent_70%)]"
        />

        {/* Original orange hand artwork, split into independently animated layers. */}
        <div aria-hidden className="pointer-events-none absolute -top-[8%] left-[20%] h-full w-[80%]">
          <motion.div style={{ x: reachX, y: reachY }} className="absolute inset-y-0 left-0 w-1/2">
            <Image src="/v1/hand-reach.png" alt="" fill sizes="50vw" className="object-fill" />
          </motion.div>
          <motion.div style={{ x: meetX, y: meetY }} className="absolute inset-y-0 -right-[4%] w-[54%]">
            <Image src="/v1/hand-meet.png" alt="" fill sizes="50vw" className="object-fill" />
          </motion.div>
        </div>

        <motion.p style={{ opacity: copy, left: `max(16px, ${u(25)})`, top: `max(88px, ${u(106)})`, fontSize: label }} className="absolute font-display font-light uppercase leading-[0.8] tracking-[0.16em]">
          Not the finish line
        </motion.p>
        <motion.p style={{ opacity: copy, right: u(40), top: "23%", fontSize: label }} className="absolute hidden font-display font-light uppercase leading-[0.8] tracking-[0.16em] md:block">
          It’s step one
        </motion.p>

        <ContactTarget progress={hold} shown={shown} onDone={touch} buttonRef={holdRef} />
        <a href={`mailto:${site.businessEmail}`} className="absolute z-20 font-sans text-sm text-white underline underline-offset-4 hover:text-nav-yellow focus-visible:outline-2 focus-visible:outline-offset-4 sm:text-base" style={{ left: `max(16px, ${u(25)})`, top: `max(126px, ${u(155)})` }}>
          {site.businessEmail} ↗
        </a>

        <motion.h2
          style={{ opacity: copy, left: `max(16px, ${u(40)})`, right: "16px", fontSize: "clamp(20px, 2.5vw, 36px)" }}
          className="absolute bottom-24 whitespace-pre-line font-display font-normal uppercase leading-[1.15] tracking-[-0.025em] md:bottom-auto md:top-[70%] md:w-[min(90%,1000px)]"
        >
          {headline}
        </motion.h2>

        <footer className="absolute inset-x-0 flex justify-between gap-4 font-display font-light uppercase tracking-[0.03em] text-[#c9c5c3]" style={{ bottom: `max(16px, ${u(26)})`, paddingInline: `max(16px, ${u(45)}) max(16px, ${u(40)})`, ...small }}>
          <p data-queued-reveal>©2026 {site.name}. All rights reserved</p>
          <p data-queued-reveal>Made with love by Lauane</p>
        </footer>

      </motion.div>
      <AnimatePresence onExitComplete={refreshTone}>{open && <ContactCard onClose={hide} />}</AnimatePresence>
    </section>
  );
}
