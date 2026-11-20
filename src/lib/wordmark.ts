// The ODDCELO wordmark as styled glyphs, matching the Figma lockup (Thunder, 400px, 12px tracking):
// O in LC Italic, D Black LC, mirrored D in Medium HC, C E Black LC, mirrored L in Extra Light LC Italic, O Black LC.
export type Glyph = { char: string; className: string; transform?: string; italic?: boolean; highContrast?: boolean };

export const wordmarkGlyphs: Glyph[] = [
  { char: "O", className: "font-normal", italic: true },
  { char: "D", className: "font-black" },
  { char: "D", className: "font-medium", highContrast: true, transform: "scaleX(-1)" },
  { char: "C", className: "font-black" },
  { char: "E", className: "font-black" },
  { char: "L", className: "font-extralight", italic: true, transform: "scaleX(-1)" },
  { char: "O", className: "font-black" },
];

/** Thunder is one variable font: italic and the HC (high contrast) cut are axes, not separate files. */
export function glyphVariation(g: Glyph): React.CSSProperties | undefined {
  const axes = [g.italic && "'ital' 14", g.highContrast && "'CNTR' 100"].filter(Boolean);
  return axes.length ? { fontVariationSettings: axes.join(", ") } : undefined;
}
