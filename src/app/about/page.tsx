import { ApproachIcon } from "./ApproachIcon";
import { GridLines } from "@/components/GridLines";
import { ServiceCard } from "./ServiceCard";
import { ApproachPanel } from "./ApproachPanel";
import { AboutScene } from "./AboutScene";
import { ClientCard } from "./ClientCard";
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
];

export default function AboutPage() {
  return <main data-nav="light" className="bg-bone text-cobalt">
    <div className={styles.heroHold}><div className={styles.heroPinned}><AboutScene /></div></div>
    <ApproachPanel>
        <header className={styles.approachHeader}>
          <h2 id="approach-title">Process</h2>
          <p className={styles.processIntro}>Every project follows a clear creative process. Flexible in the details, intentional in every step.</p>
        </header>
        <div className={styles.serviceCards}>
          <ServiceCard>
            <span className={styles.serviceNumber}>[ 001 ]</span>
            <ApproachIcon kind="form" />
            <h3>Discover</h3>
            <p className={styles.cardLead}>Understand before making.</p>
            <p>I explore the brief, references and goals to find the visual idea worth pursuing.</p>
          </ServiceCard>
          <ServiceCard>
            <span className={styles.serviceNumber}>[ 002 ]</span>
            <ApproachIcon kind="texture" />
            <h3>Define</h3>
            <p className={styles.cardLead}>Set a clear visual direction.</p>
            <p>I shape form, material and light into a visual language for the piece.</p>
          </ServiceCard>
          <ServiceCard>
            <span className={styles.serviceNumber}>[ 003 ]</span>
            <ApproachIcon kind="movement" />
            <h3>Design</h3>
            <p className={styles.cardLead}>Craft with intention.</p>
            <p>I create the 3D, motion and finishing details that bring the idea to life.</p>
          </ServiceCard>
        </div>
    </ApproachPanel>
    <div className={`${styles.editorial} grid-scope relative isolate`}>
      <GridLines />
      <section className={`${styles.section} ${styles.collaborations}`} aria-labelledby="clients-title">
        <h2 id="clients-title" className={styles.collabEyebrow}>[ Selected collaborations ]</h2>
        <div className={styles.clientGrid}>{clients.map(client => <ClientCard key={client.slug} {...client} />)}</div>
      </section>


    </div>
    <Contact overlap reveal headline={"Bring the idea.\nLet’s make it move."} />
  </main>;
}
