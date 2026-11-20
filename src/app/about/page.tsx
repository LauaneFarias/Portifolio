import Link from "next/link";
import { ProcessPreview } from "./ProcessPreview";
import { GridLines } from "@/components/GridLines";
import { ServiceCard } from "./ServiceCard";
import { ApproachPanel } from "./ApproachPanel";
import { AboutScene } from "./AboutScene";
import { Contact } from "@/components/sections/Contact";
import styles from "./about.module.css";

export const metadata = {
  title: "About Marcelo | Oddcelo",
  description: "Meet Marcelo, the multidisciplinary 3D artist and motion designer behind Oddcelo, based in Dubai.",
};

const clients = [
  { name: "Nike", project: "DAMN5", slug: "nike-damn5" },
  { name: "Microsoft", project: "OneNote", slug: "microsoft-onenote" },
  { name: "Spotify", project: "Top Podcasts", slug: "spotify-top-podcasts" },
  { name: "Netflix", project: "Tudum", slug: "netflix-tudum" },
  { name: "Burger King", project: "Emoji Ice Cream", slug: "burger-king-emoji" },
  { name: "Puma", project: "Al Hilal", slug: "puma-al-hilal" },
  { name: "McCafé", project: "McPop", slug: "mccafe-mcpop" },
  { name: "Cartier", project: "Juste un Clou", slug: "cartier" },
  { name: "Zissou", project: "Mattress", slug: "zissou-mattress" },
  { name: "Jeph", project: "3D Glass", slug: "jeph-3d-glass" },
];

export default function AboutPage() {
  return <main data-nav="light" className="bg-bone text-cobalt">
    <div className={styles.heroHold}><div className={styles.heroPinned}><AboutScene /></div></div>
    <ApproachPanel>
        <header className={styles.approachHeader}>
          <p className={styles.eyebrow}>Approach</p>
          <h2 id="approach-title">From an idea<br />to something that moves.</h2>
        </header>
        <p className={styles.processIntro}>Shape, texture, movement. Three ways I explore an idea through 3D and animation.</p>
        <div className={styles.serviceCards}>
          <ServiceCard>
            <span className={styles.serviceNumber}>01 / Form</span>
            <ProcessPreview slug="spotify-top-podcasts" label="Project excerpt — Spotify, Top Podcasts" />
            <h3>Give it shape.</h3>
            <p>Explore composition and form to build a visual world around an idea.</p>
          </ServiceCard>
          <ServiceCard>
            <span className={styles.serviceNumber}>02 / Texture</span>
            <ProcessPreview slug="mccafe-mcpop" label="Project excerpt — McCafé, McPop" />
            <h3>Make it tactile.</h3>
            <p>Use materials, colour and light to give that world its own character.</p>
          </ServiceCard>
          <ServiceCard>
            <span className={styles.serviceNumber}>03 / Movement</span>
            <ProcessPreview slug="microsoft-onenote" label="Project excerpt — Microsoft, OneNote" />
            <h3>Bring it to life.</h3>
            <p>Find the rhythm through animation, from small gestures to the final sequence.</p>
          </ServiceCard>
        </div>
    </ApproachPanel>
    <div className={`${styles.editorial} grid-scope relative isolate`}>
      <GridLines />
      <section className={`${styles.section} ${styles.collaborations}`} aria-labelledby="clients-title">
        <h2 id="clients-title" className={styles.eyebrow}>Selected collaborations</h2>
        <div>
          <ul className={styles.clientList}>{clients.slice(0, 8).map(client => <li key={client.slug}><Link href={`/work/${client.slug}`}>{client.name}</Link></li>)}</ul>
          <Link href="/work" className={styles.workLink}>Explore the projects <span aria-hidden>↗</span></Link>
        </div>
      </section>


    </div>
    <section className={styles.personal} aria-labelledby="outside-title">
      <p className={styles.eyebrow}>Outside the studio</p>
      <div><h2 id="outside-title">Away from the screen.</h2><p>Skating. Music. Training.</p></div>
    </section>
    <Contact overlap={false} headline={"Bring the idea.\nLet’s make it move."} />
  </main>;
}
