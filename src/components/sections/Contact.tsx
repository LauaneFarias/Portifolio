"use client";
import { curvedReveal } from "@/lib/curvedReveal";

import { ContactHands } from "@/components/ContactHands";
import { GridLines } from "@/components/GridLines";
import { CVButton } from "@/components/CVButton";
import dynamic from "next/dynamic";
import cardStyles from "./ContactCard.module.css";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
  type AnimationPlaybackControls,
} from "framer-motion";
import Image from "next/image";
import buttonStyles from "@/components/NavLogo.module.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/lib/site";
import { getLenis } from "@/components/SmoothScroll";
import { u } from "@/lib/utils";

const MossGrid = dynamic(() => import("@/components/effects/moss-grid"), { ssr: false });

const EASE = [0.22, 1, 0.36, 1] as const;

// Contact-card stage sizes are Figma pixels scaled by --c (fits the 647px card on any screen),
// positioned from the frame centre (720, 450).
const c = (n: number) => `calc(var(--c) * ${n})`;

const refreshTone = () => window.dispatchEvent(new Event("tone:refresh"));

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
      className="contact-dialog pointer-events-auto fixed inset-0 m-0 h-svh max-h-none w-screen max-w-none overflow-hidden border-0 bg-transparent p-0 text-cobalt [--c:min(1.35px,calc((100vw-40px)/820),calc((100svh-64px)/640))]"
    >
      <button type="button" tabIndex={-1} aria-label="Close contact details" onClick={onClose} className="absolute inset-0 cursor-default bg-navy/20 backdrop-blur-[14px]" />
      <div className="absolute left-1/2 top-1/2 size-0">
        <motion.div
          initial={reduce ? false : { scale: 0.7, opacity: 0, y: 40 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={reduce ? undefined : { scale: 0.85, opacity: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: EASE }}
          className={`${cardStyles.card} z-10 font-display`}
        >
          <h2 className={cardStyles.heading}>
            Available
            <br />
            worldwide
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close contact details"
            className={`${cardStyles.close} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>

          <div className={cardStyles.details}>
            <p className={cardStyles.location}>
              Based in Dubai
              <br />
              United Arab Emirates
              <br />
              From Brazil
            </p>

            <dl className={cardStyles.contacts}>
              {[
                ["Projects & opportunities", site.businessEmail],
                ["General", site.email],
              ].map(([label, email]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    <CopyEmail email={email} />
                  </dd>
                </div>
              ))}
            </dl>

            <div className={cardStyles.cv}>
              <CVButton className={`${buttonStyles.menuButton} ${buttonStyles.contactButton}`}>
                <span className={buttonStyles.menuLabel}>View CV</span>
                <span aria-hidden className={buttonStyles.menuArrow}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 18 18 6M6 6h12v12" /></svg></span>
              </CVButton>
            </div>
          </div>

          <Image unoptimized loading="eager" src="/v1/mark.svg" alt="" width={83} height={101} className={cardStyles.mark} />

          <ul className={cardStyles.socials}>
            {site.socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} aria-label={s.label} title={s.label} className={`${cardStyles.socialLink} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}>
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
        <div aria-hidden className="pointer-events-none absolute z-20" style={{ left: c(-470), top: c(80), width: c(260), height: c(334) }}>
          <ContactHands variant="ily"><img src="/images/hand-horns.png" alt="" width={1200} height={1200} loading="eager" className="block size-full object-contain" /></ContactHands>
        </div>
      </div>
    </motion.dialog>
  );
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function Contact({ homeGrid = false, overlap = true, reveal = true, headline = "Our first creative touch\nOn a click of distance" }: { homeGrid?: boolean; overlap?: boolean; reveal?: boolean; headline?: string }) {
  const [open, setOpen] = useState(false);
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const holdRef = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();
  const hold = useMotionValue(0);
  const { scrollYProgress: revealProgress } = useScroll({ target: section, offset: overlap ? ["start start", "end end"] : ["start end", "start start"] });
  const circleReveal = useTransform(revealProgress, progress => curvedReveal(progress, "%", false, overlap ? 12 : 36));

  // Replay the copy entrance when the footer returns to view.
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
  const copy = useTransform(t, (v) => clamp((v - 0.4) / 0.3));

  const glow = useTransform(hold, [0, 1], [0, 1]);
  const dim = useTransform(hold, [0, 1], [0, 0.45]);

  // Open the floating contact card after the light pulse
  const show = useCallback(() => {
    setOpen(true);
    animate(hold, 0, { duration: 0.8, delay: 0.6 });
  }, [hold]);
  // On activation, a light pulse introduces the contact card.
  const spark = useMotionValue(0);
  const sparkScale = useTransform(spark, [0, 1], [0.2, 3.2]);
  const sparkOpacity = useTransform(spark, [0, 0.2, 1], [0, 1, 0]);
  const busy = useRef(false);
  const touch = useCallback(async () => {
    if (busy.current || (!reduce && revealProgress.get() < 0.9)) return;
    busy.current = true;
    if (hold.get() < 1) await animate(hold, 1, { duration: reduce ? 0 : 1, ease: "linear" });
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
    <section id="contact" ref={section} className={`relative z-30 pointer-events-none ${overlap ? "-mt-[100svh] h-[200svh]" : "mt-0 h-svh min-h-[640px]"} text-white motion-reduce:mt-0 motion-reduce:h-auto`}>
      <motion.div
        ref={stage}
        data-nav="light"
        style={{ clipPath: reduce || !reveal ? "none" : circleReveal }}
        className="pointer-events-auto sticky top-0 h-svh min-h-[640px] overflow-hidden noise-surface [--rx:50%] [--ry:50%]"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <MossGrid />
          <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_35%,transparent_49%)]">
            <GridLines absolute cols={homeGrid ? 5 : 4} rows={homeGrid ? 4 : 3} />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        </div>

        <motion.div aria-hidden style={{ opacity: dim }} className="absolute inset-0 bg-navy" />
        <motion.div
          aria-hidden
          style={{ opacity: glow, background: "radial-gradient(circle at var(--rx) var(--ry), rgb(195 228 224 / 0.55), rgb(98 140 88 / 0.12) 22%, transparent 45%)" }}
          className="absolute inset-0"
        />

        <motion.div
          aria-hidden
          style={{ left: "var(--rx)", top: "var(--ry)", scale: sparkScale, opacity: sparkOpacity, width: `max(80px, ${u(120)})`, height: `max(80px, ${u(120)})` }}
          className="pointer-events-none absolute z-[5] -ml-[max(40px,calc(var(--u)*60))] -mt-[max(40px,calc(var(--u)*60))] rounded-full bg-[radial-gradient(circle,rgb(255_255_255)_0%,rgb(195_228_224/0.8)_25%,rgb(98_140_88/0.25)_55%,transparent_70%)]"
        />

        <motion.p style={{ opacity: copy, left: `max(16px, ${u(25)})`, top: `max(88px, ${u(106)})`, fontSize: label }} className="absolute font-display font-light uppercase leading-[0.8] tracking-[0.16em]">
          Not the finish line
        </motion.p>
        <motion.p style={{ opacity: copy, right: u(40), top: "23%", fontSize: label }} className="absolute hidden font-display font-light uppercase leading-[0.8] tracking-[0.16em] md:block">
          It’s step one
        </motion.p>

        <button
          ref={holdRef}
          type="button"
          aria-label="Open contact details"
          onClick={touch}
          className="absolute inset-0 z-10 cursor-pointer touch-pan-y focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-white"
        />
        <a href={`mailto:${site.businessEmail}`} className="absolute z-20 font-sans text-sm text-white no-underline hover:text-nav-yellow focus-visible:outline-2 focus-visible:outline-offset-4 sm:text-base" style={{ left: `max(16px, ${u(25)})`, top: `max(126px, ${u(155)})` }}>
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
