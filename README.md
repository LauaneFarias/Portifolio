// Built using Hyperiux Vault: [https://vault.hyperiux.com](https://vault.hyperiux.com)
// Installed Effect:moss-grid
// Installed Effect:arrow-fill-button
// Installed Effect:phantom-image-trail

# Next Creative Starter

A Next.js 16 + Tailwind CSS v4 starter, pre-loaded with the libraries used for
animation, 3D and smooth-scroll work — so a new project starts with everything
installed.

## Included libraries

**Animation / interaction**
- `gsap` + `@gsap/react` — timelines, ScrollTrigger
- `framer-motion` — component animation
- `lenis` (+ legacy `@studio-freight/lenis`) — smooth scroll

**3D / WebGL**
- `three` + `@react-three/fiber` + `@react-three/drei`
- `ogl` — lightweight WebGL (used for shader effects)

**UI**
- `@radix-ui/*` — dialog, dropdown, navigation-menu, slot
- `lucide-react` — icons
- `class-variance-authority`, `clsx`, `tailwind-merge` — class utilities (see `src/lib/utils.ts`)
- `next-themes` — theming
- `sharp` — image optimization

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Notes
- `cn()` helper is in `src/lib/utils.ts`.
- `next.config.ts` sets `distDir: ".next.nosync"` so the build dir isn't broken
  by iCloud sync (relevant if you keep projects in `~/Desktop`). Remove it if
  not needed.
