import { TypingTitle } from "./TypingTitle";
import { GridLines } from "@/components/GridLines";
import { ParticlePortrait } from "@/components/ParticlePortrait";
import styles from "./about.module.css";

export function AboutScene() {
  return <section data-nav="light" className={`${styles.hero} bg-bone text-cobalt`} aria-labelledby="about-title">
    <GridLines absolute />
    <h1 id="about-title" className="sr-only">About Marcelo — Oddcelo, motion designer</h1>
    <div className={`${styles.copy} ${styles.welcomeCopy}`}>
      <div className={styles.welcome}>
        <TypingTitle />
        <p>I’m Marcelo, a Brazilian 3D artist and motion designer based in Dubai. I create imagery and animated films, exploring shape, texture and movement.</p>
        <a className={styles.scrollCue} href="#approach"><span aria-hidden="true" className="scroll-chevrons"><span /><span /><span /></span>Explore my approach</a>
      </div>
    </div>
    <div className={styles.wordmark} aria-hidden="true">
      {["ODD", "CELO"].map(word => <svg key={word} viewBox="0 0 400 300" preserveAspectRatio="none">
        <defs><linearGradient id={`about-ink-${word}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-cobalt)" /><stop offset="100%" stopColor="var(--color-navy)" /></linearGradient></defs>
        <defs>{Array.from({ length: 6 }, (_, i) => <clipPath id={`about-slice-${word}-${i}`} key={i}><rect x="-30" y={i * 50} width="460" height="50" /></clipPath>)}</defs>
        {Array.from({ length: 6 }, (_, i) => <g key={i} clipPath={`url(#about-slice-${word}-${i})`}>
          <g className={styles.glitchSlice} style={{ "--slice-shift": `${[0, -12, 7, -5, 11, 0][i]}px`, "--slice-delay": word === "CELO" ? "80ms" : "0ms" } as React.CSSProperties}>
            <text x="0" y="300" textLength="400" lengthAdjust="spacingAndGlyphs" fill={`url(#about-ink-${word})`}>{word}</text>
          </g>
        </g>)}
      </svg>)}
    </div>
    <div className={styles.portrait} role="img" aria-label="Marcelo in profile"><div className={styles.portraitMotion}><ParticlePortrait /></div></div>
    <div className={styles.fade} aria-hidden="true" />
  </section>;
}
