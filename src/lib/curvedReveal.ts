/** Broad rising edge shared by page and scroll-driven section reveals. */
export function curvedReveal(progress: number, unit: "%" | "svh" = "%", exit = false, curveStrength = 36) {
  const p = Math.min(1, Math.max(0, progress));
  const edge = 101 - p * 102;
  const curve = curveStrength * Math.sin(Math.PI * p);
  const points = Array.from({ length: 33 }, (_, i) => {
    const x = i / 32;
    return `${x * 100}% ${edge - curve * 4 * x * (1 - x)}${unit}`;
  });
  return exit
    ? `polygon(0% 0%,100% 0%,${points.reverse().join(",")})`
    : `polygon(${points.join(",")},100% 100%,0% 100%)`;
}
