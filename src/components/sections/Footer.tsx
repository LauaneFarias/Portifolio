import { GridLines } from "@/components/GridLines";
import Image from "next/image";
import { ButtonLink } from "@/components/ButtonLink";
import { SpotlightWordmark } from "@/components/SpotlightWordmark";
import { site } from "@/lib/site";
import { u } from "@/lib/utils";

const heading = "font-display text-sm uppercase tracking-[0.3em] opacity-60";

// Light footer in the spirit of osmo.supply: contact at the top, the wordmark running edge to edge, and a mono bar underneath.
export function Footer() {
  return (
    <footer data-nav="light" className="grid-scope relative flex min-h-svh flex-col overflow-hidden bg-bone text-cobalt">
      <GridLines />
      <div className="px-5 pb-4 pt-28 md:px-[max(20px,calc(var(--u)*42))] md:pt-[max(112px,calc(var(--u)*120))]">
        <div>
          <p className={heading}>Have a project in mind?</p>
          <a
            href={`mailto:${site.email}`}
            className="mt-4 block font-display font-black uppercase leading-none underline-offset-8 hover:underline"
            style={{ fontSize: `max(32px, ${u(56)})` }}
          >
            {site.email}
          </a>
          <ButtonLink href={`mailto:${site.email}?subject=New%20project`} className="mt-8">
            Start a project
          </ButtonLink>
        </div>
      </div>

      {/* Full-width wordmark with a spotlight that follows the cursor */}
      <SpotlightWordmark className="mt-auto -mb-[3vw]" />

      <div className="flex flex-col items-center justify-center gap-2 px-5 py-6 md:flex-row md:gap-8">
        <p className="font-mono text-[11px] uppercase tracking-wider">© {new Date().getFullYear()} {site.name}</p>
        <Image src="/svg/logo.svg" alt="" width={65} height={79} className="h-4 w-auto" />
        <p className="font-mono text-[11px] uppercase tracking-wider">Motion designer</p>
      </div>
    </footer>
  );
}
