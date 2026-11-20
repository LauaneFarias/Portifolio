"use client";

import { useEffect, useState } from "react";

/** light: cobalt UI on bone. dark: white UI on cobalt. blend: white UI drawn with mix-blend-mode exclusion (yellow on cobalt). */
export type Tone = "light" | "dark" | "blend";

/** Reads data-nav on the section under a screen point, so fixed UI stays legible on bone and cobalt.
 *  `at` returns the point to test (in viewport pixels); it is read on every scroll and resize. */
export function useSectionTone(at: () => [number, number]): Tone {
  const [tone, setTone] = useState<Tone>("light");
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const [x, y] = at();
      const hit = document
        .elementsFromPoint(x, y)
        .find((n): n is HTMLElement => n instanceof HTMLElement && !!n.dataset.nav);
      const value = hit?.dataset.nav;
      setTone(value === "dark" || value === "blend" ? value : "light");
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Sections can change tone without scrolling (e.g. the contact card opening)
    window.addEventListener("tone:refresh", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("tone:refresh", schedule);
    };
    // `at` is expected to be a stable module-level function
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return tone;
}
