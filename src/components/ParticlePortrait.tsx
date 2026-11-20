import Image from "next/image";

/** Static photographic scan treatment; no pointer listeners or particle simulation. */
export function ParticlePortrait() {
  return (
    <div className="portrait-scan absolute inset-0">
      <Image src="/about/portrait.png" alt="" fill sizes="(min-width: 768px) 48vw, 90vw" className="portrait-scan-photo object-cover" />
      <div aria-hidden className="portrait-scan-silhouette absolute inset-0">
        <div className="portrait-scan-lines absolute inset-0" />
        <div className="portrait-scan-sweep absolute inset-x-0 h-16" />
      </div>
    </div>
  );
}
