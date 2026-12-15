"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState } from "react";
import { getLenis } from "./SmoothScroll";
import buttons from "./NavLogo.module.css";
import styles from "./CVButton.module.css";

function Arrow({ close = false }: { close?: boolean }) {
  return <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={close ? "M6 6l12 12M18 6 6 18" : "M6 18 18 6M6 6h12v12"} /></svg>;
}

export function CVButton({ className, children }: { className?: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [container, setContainer] = useState<HTMLElement | undefined>(undefined);
  useEffect(() => {
    if (!open) return;
    const lenis = getLenis();
    const wasStopped = lenis?.isStopped;
    lenis?.stop();
    return () => { if (!wasStopped) lenis?.start(); };
  }, [open]);
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger className={children ? className : `${className ?? ""} ${buttons.menuButton} ${styles.button}`} onClick={event => setContainer(event.currentTarget.closest("dialog") ?? undefined)}>{children ?? <><span className={buttons.menuLabel}>View CV</span><span className={buttons.menuArrow}><Arrow /></span></>}</Dialog.Trigger>
    <Dialog.Portal container={container}>
      <Dialog.Overlay className={styles.overlay} />
      <Dialog.Content className={styles.panel} data-lenis-prevent aria-describedby="cv-summary">
        <div className={styles.top}><span>Profile / CV</span><Dialog.Close className={`${buttons.menuButton} ${styles.button} ${styles.close}`}><span className={buttons.menuLabel}>Close</span><span className={buttons.menuArrow}><Arrow close /></span></Dialog.Close></div>
        <Dialog.Title className={styles.title}>Marcelo Tadeu.</Dialog.Title>
        <p className={styles.role}>Senior 3D Motion Designer · Oddcelo</p>
        <Dialog.Description id="cv-summary" className={styles.summary}>Senior multidisciplinary motion designer based in Dubai, creating 2D and 3D motion graphics for agencies, studios and global brands. I lead production from concept and look development to asset creation, animation and delivery, combining 2D, 3D and AI workflows.</Dialog.Description>
        <div className={styles.actions} role="group" aria-label="CV downloads">
          <span className={styles.downloadLabel}>CV (PDF)</span>
          <div className={styles.languageOptions}>
            <div className={styles.download}><button className={`${buttons.menuButton} ${styles.button} ${styles.languageButton}`} disabled aria-label="Portuguese CV — coming soon" aria-describedby="pt-cv-note"><span className={buttons.menuLabel}>PT</span><span className={buttons.menuArrow}><Arrow /></span></button><p id="pt-cv-note">Em breve</p></div>
            <div className={styles.download}><a className={`${buttons.menuButton} ${styles.button} ${styles.languageButton}`} href="/cv/marcelo-tadeu-cv.pdf" download="Marcelo-Tadeu-CV-EN.pdf" aria-label="Download CV in English"><span className={buttons.menuLabel}>EN</span><span className={buttons.menuArrow}><Arrow /></span></a></div>
          </div>
        </div>
        <div className={styles.portrait}><img src="/about/portrait.png" alt="Marcelo in profile" width="1000" height="1000" /></div>
        <section className={styles.section}><h2>Experience</h2><div>
          <article><h3>Senior 3D Motion Designer · Them Again</h3><p className={styles.period}>May 2024 – Present · Dubai, UAE</p><p>Lead end-to-end 2D/3D motion for pitches, campaigns and case films. Develop concepts, styleframes and reusable animation systems, collaborating with creative directors, designers and producers through final delivery.</p></article>
          <article><h3>3D Motion Designer · And Us Agency</h3><p className={styles.period}>April 2023 – April 2024 · Dubai, UAE</p><p>Produced motion for regional and global campaigns, pitch decks and case films. Built modular templates, rigs and styleframes to support fast iteration and consistent delivery.</p></article>
          <article><h3>Freelance Motion Designer</h3><p className={styles.period}>February 2019 – March 2023 · Brazil</p><p>Delivered 2D/3D projects for advertising, social media and branded content, from discovery and treatments through animation and delivery. Managed budgets, timelines and remote collaboration.</p></article>
          <article><h3>3D Generalist · The End Studio</h3><p className={styles.period}>January 2022 – August 2022 · São Paulo, Brazil</p><p>Worked across modelling, texturing, lighting and animation for large-scale productions, including projects for Burger King, Motorola and Zissou.</p></article>
        </div></section>
        <section className={styles.section}><h2>Education</h2><div>
          <article><h3>Creative Direction with AI · Aprender Design</h3><p className={styles.period}>Course · July 2026</p></article>
        </div></section>
        <section className={styles.section}><h2>Skills & AI</h2><p>Motion graphics · Visual storytelling · Branding & campaigns · 3D animation · Social media motion content · Project-level creative direction · Look development · 3D asset creation · Lighting & rendering · Higgsfield · Magnific</p></section>
        <section className={styles.section}><h2>Languages</h2><p>Portuguese · English · Spanish</p></section>
        <section className={styles.section}><h2>Interests</h2><p>Skating · Music · Training</p></section>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
