import { RevealPortrait } from "@/components/RevealPortrait";
import { GridLines } from "@/components/GridLines";
import buttonStyles from "@/components/NavLogo.module.css";
import styles from "./about.module.css";

export function AboutScene() {
  return <section data-nav="light" className={`${styles.hero} ${styles.profileHero}`} aria-labelledby="about-title">
    <h1 id="about-title" className="sr-only">About Marcelo — Oddcelo, motion designer</h1>
    <GridLines cols={5} rows={4} absolute color="#f2f0ed" />

    <div className={styles.profilePortrait} role="img" aria-label="Marcelo in profile">
      <RevealPortrait base="/about/profile-about-cut.png" reveal="/about/profile-about-reveal-cut.png" />
    </div>

    <div className={styles.profileAvailability}>
      <span aria-hidden="true" />
      Available worldwide
    </div>

    <div className={styles.profileHeadline}>
      <h2>I turn ideas into motion with 3D, motion graphics, and AI.</h2>
    </div>

    <div className={styles.profileCopy}>
      <p>I’m a Brazilian 3D generalist and motion designer based in Dubai. I move across disciplines to find the right visual language for every project, from the first idea to the final frame.</p>
      <p>I’ve made product films and campaigns for Nike, Microsoft, Spotify, Netflix and Burger King, built in Cinema 4D, Houdini and Redshift.</p>
      <a className={`${buttonStyles.menuButton} ${styles.profileEmail}`} data-tone="light" href="mailto:job@oddcelo.com">
        <span className={buttonStyles.menuLabel}>Email me</span>
        <span className={buttonStyles.menuArrow} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square">
            <path d="M6 18 18 6M6 6h12v12" />
          </svg>
        </span>
      </a>
    </div>
  </section>;
}
