// Project films, copied from Celo/public/projects/VIDEOS into public/films.
// Each slug has three files: the full film (/films/<slug>.mp4), a 6-second muted loop for the list
// (/films/preview/<slug>.mp4) and a poster frame (/films/poster/<slug>.webp). The hero gallery uses a lighter copy of the
// loop (/films/hero/<slug>.mp4, 480px tall, muted) since it plays many at once.
// Featured films get a large row in the Work section; the rest appear in the "All work" index below it.
export type WorkCategory = "2D" | "3D";
export type Work = { category: WorkCategory; slug: string; client: string; tag: string; width: number; height: number; featured?: boolean; socialMedia?: boolean };

export const works: Work[] = [
  { category: "3D", slug: "microsoft-onenote", client: "Microsoft", tag: "OneNote", width: 1024, height: 576, featured: true },
  { category: "2D", slug: "puma-al-hilal", client: "Puma", tag: "Al Hilal", width: 1024, height: 576, featured: true },
  { category: "3D", slug: "cartier", client: "Cartier", tag: "Juste un Clou", width: 576, height: 1024, featured: true },
  { category: "3D", slug: "netflix-tudum", client: "Netflix", tag: "Tudum", width: 1024, height: 576, featured: true },
  { category: "3D", slug: "mccafe-mcpop", client: "McCafé", tag: "McPop", width: 1920, height: 1080, featured: true },
  { category: "3D", slug: "nike-damn5", client: "Nike", tag: "DAMN5", width: 1024, height: 576, featured: true },
  { category: "3D", slug: "spotify-top-podcasts", client: "Spotify", tag: "Top Podcasts", width: 1920, height: 1080 },
  { category: "2D", slug: "adidas-al-nassr", client: "Adidas", tag: "Al Nassr", width: 720, height: 404 },
  { category: "2D", slug: "mcdonalds-campaign", client: "McDonald’s", tag: "JJK Campaign", width: 1920, height: 1080 },
  { category: "3D", slug: "nike-not-like-you", client: "Nike", tag: "Not Like You", width: 1024, height: 576 },
  { category: "3D", slug: "burger-king-emoji", client: "Burger King", tag: "Emoji Ice Cream", width: 1024, height: 576 },
  { category: "3D", slug: "zissou-mattress", client: "Zissou", tag: "Mattress", width: 1920, height: 1080 },
  { category: "3D", slug: "jeph-3d-glass", client: "Jeph", tag: "3D Glass", width: 1920, height: 1080 },
];

export const film = (w: Work) => `/films/${w.slug}.mp4`;
export const preview = (w: Work) => w.slug === "mcdonalds-campaign" ? `/films/${w.slug}/mcdonalds-ksa.mp4` : `/films/preview/${w.slug}.mp4`;
export const poster = (w: Work) => w.slug === "mcdonalds-campaign" ? `/films/poster/${w.slug}.svg` : `/films/poster/${w.slug}.webp`;
export const heroLoop = (w: Work) => w.slug === "mcdonalds-campaign" ? `/films/${w.slug}/mcdonalds-ksa.mp4` : `/films/hero/${w.slug}.mp4`;
