import Image from "next/image";
import { Contact } from "@/components/sections/Contact";
import { site } from "@/lib/site";
import { ContactForm } from "./ContactForm";
import styles from "./contact.module.css";

export const metadata = {
  title: "Contact Marcelo | Oddcelo",
  description: "Get in touch with Marcelo, a Brazilian 3D artist and motion designer working with animation and AI-driven visuals, based in Dubai. Available for projects worldwide.",
};

export default function ContactPage() {
  return <main className={styles.page} data-nav="light">
    <section className={styles.content} data-nav="dark" aria-labelledby="contact-title">
      <div className={styles.layout}>
        <div className={styles.introduction}>
          <p className={styles.eyebrow}>Contact / New projects</p>
          <h1 id="contact-title">Every good project starts with a conversation. Tell me what you’re working on, and let’s work out the best way to bring it to life.</h1>
          <a className={styles.email} href={`mailto:${site.businessEmail}`}>{site.businessEmail}<span aria-hidden>↗</span></a>
          <Image className={styles.portrait} src="/about/profile-about.jpg" alt="Marcelo Tadeu" width={400} height={500} sizes="(max-width: 800px) 44vw, 200px" />
          <p className={styles.availability}>Based in Dubai, UAE <span>·</span> Available worldwide</p>
        </div>
        <div className={styles.formColumn}>
          <ContactForm />
        </div>
      </div>
    </section>
    <Contact overlap headline={"A new project,\nlet’s make it move."} />
  </main>;
}
