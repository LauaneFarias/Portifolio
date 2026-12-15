import styles from "./about.module.css";

export function ApproachIcon({ kind }: { kind: "form" | "texture" | "movement" }) {
  return <div className={styles.approachIcon} data-kind={kind} aria-hidden="true">
    <svg viewBox="0 0 320 200" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <defs>
        <pattern id={`approach-dots-${kind}`} width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="1.15" fill="#a5a5a5" stroke="none" />
        </pattern>
      </defs>
      {kind === "form" && <>
        <path d="m160 27 70 40-70 40-70-40Z" fill={`url(#approach-dots-${kind})`} />
        <path d="m90 67 70 40v78l-70-40Z" fill={`url(#approach-dots-${kind})`} />
        <path d="m160 107 70-40v78l-70 40Z" fill={`url(#approach-dots-${kind})`} />
        <path d="m125 47 70 40m-70 0 70-40M125 87v78m70-78v78m-105-59 70 40 70-40" opacity=".35" />
      </>}
      {kind === "texture" && <>
        <path d="m160 107 88 44-88 44-88-44Z" fill={`url(#approach-dots-${kind})`} />
        <path d="m160 70 88 44-88 44-88-44Z" fill={`url(#approach-dots-${kind})`} />
        <path d="m160 25 88 44-88 44-88-44Z" fill={`url(#approach-dots-${kind})`} />
        {[0,1,2,3,4].map(i => <path key={i} d={`m${90+i*16} ${78+i*8} 70-35`} stroke="currentColor" opacity=".5" />)}
        <path d="M72 79v62m176-62v62m-88-18v62" strokeDasharray="3 5" opacity=".45" />
      </>}
      {kind === "movement" && <>
        <path d="m65 60 65-33v94l-65 33Z" fill={`url(#approach-dots-${kind})`} />
        <path d="m105 77 65-33v94l-65 33Z" fill={`url(#approach-dots-${kind})`} />
        <path d="m145 94 65-33v94l-65 33Z" fill={`url(#approach-dots-${kind})`} />
        <path d="m167 109 23 5-23 28Z" fill="currentColor" stroke="currentColor" />
        <path d="m228 87 32-16m-10-5 10 5-2 12M58 172l60 26" />
      </>}
    </svg>
  </div>;
}
