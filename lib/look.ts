import type { Design, Palette, Theme } from "@/types";
import { FONTS, THEMES } from "@/content/themes";

export interface Look { palette: Palette; display: string; body: string; pattern: string; frame: string; scale: number; bgImage: string | null }
export function resolveLook(design: Design, themes: Theme[] = THEMES): Look {
  const theme = themes.find((t) => t.key === design.theme) ?? THEMES[0]!;
  const base = (design.palette && themes.find((t) => t.key === design.palette)?.palette) || theme.palette;
  const font = FONTS.find((f) => f.key === (design.font ?? theme.font)) ?? FONTS[0]!;
  const palette = { ...base, ...(design.textColor ? { ink: design.textColor, soft: design.textColor } : {}), ...(design.bgColor ? { bg: design.bgColor, bg2: design.bgColor } : {}) };
  return { palette, display: font.display, body: font.body, pattern: theme.pattern, frame: theme.frame, scale: design.scale, bgImage: design.bgImage };
}
export function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m) as [number, number]; return (x + 0.05) / (y + 0.05); };
/** Black-ish or white text, whichever reads better on a colour. */
export const onColor = (hex: string) => (contrast(hex, "#FFFFFF") >= contrast(hex, "#1D0F38") ? "#FFFFFF" : "#1D0F38");
export function lookVars(l: Look): React.CSSProperties {
  const p = l.palette;
  // Page ink sits on the page background, card ink on the card.
  const pageInk = contrast(p.ink, p.bg) >= 4.5 ? p.ink : onColor(p.bg);
  return { "--bg": p.bg, "--bg2": p.bg2, "--surface": p.surface, "--ink": p.ink, "--soft": p.soft, "--a": p.a, "--b": p.b, "--c": p.c, "--on-a": onColor(p.a), "--on-b": onColor(p.b), "--on-c": onColor(p.c), "--page-ink": pageInk,
    "--display": l.display, "--body": l.body, "--scale": l.scale } as React.CSSProperties;
}

export interface Starter { name: string; design: Partial<Design> }
const STARTERS: Starter[] = [
  { name: "Playful", design: { theme: "kite-day", effect: "confetti", layout: "bold" } },
  { name: "Romantic", design: { theme: "pastel-romance", effect: "hearts", layout: "photo" } },
  { name: "Grand", design: { theme: "royal-gold", effect: "sparkle", layout: "classic" } },
  { name: "Quiet", design: { theme: "minimal-elegant", effect: "none", layout: "postcard" } },
  { name: "Late night", design: { theme: "neon-party", effect: "confetti", layout: "bold" } },
  { name: "Garden", design: { theme: "floral", effect: "petals", layout: "photo" } },
  { name: "Old school", design: { theme: "retro", effect: "none", layout: "postcard" } },
  { name: "Festive", design: { theme: "festive-traditional", effect: "marigold", layout: "classic" } },
  { name: "Moonlit", design: { theme: "crescent-night", effect: "stars", layout: "classic" } },
  { name: "Handwritten", design: { theme: "monsoon-letter", effect: "none", layout: "postcard" } },
];
const CALM = ["Quiet", "Moonlit", "Handwritten"];
/** Ready-made looks for the template picker. Reflective days only get the calm ones. */
export const startersFor = (ownTheme: string, reflective: boolean): Starter[] => STARTERS.filter((s) => s.design.theme !== ownTheme && (!reflective || CALM.includes(s.name)));
