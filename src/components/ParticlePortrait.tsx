import Image from "next/image";

/** Static photographic scan treatment; no pointer listeners or particle simulation. */
export function ParticlePortrait({ src = "/about/portrait.png", className = "object-cover" }: { src?: string; className?: string }) {
  return <Image src={src} alt="" fill sizes="(min-width: 768px) 48vw, 90vw" className={className} />;
}
