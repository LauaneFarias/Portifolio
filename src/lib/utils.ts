import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind class names (conditional + conflict-resolved). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Scale a value in Figma pixels (1440px frame) to the viewport: `u(400)` → `calc(var(--u) * 400)`. */
export const u = (px: number) => `calc(var(--u) * ${px})`;

/** Like `u()` for display type, scaled by `--type-scale` (see globals.css). */
export const ud = (px: number) => `calc(var(--u) * var(--type-scale) * ${px})`;
