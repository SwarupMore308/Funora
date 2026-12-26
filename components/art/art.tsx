import type { Activity, Palette } from "@/types";
import { THEMES } from "@/content/themes";
import { onColor } from "@/lib/look";
import { MOTIFS } from "./motifs";

/** One illustration. The markup is a constant from motifs.ts, never user input. */
export function Motif({ name, className, style, title }: { name: string; className?: string; style?: React.CSSProperties; title?: string }) {
  return <svg viewBox="0 0 100 100" className={className} style={style} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} dangerouslySetInnerHTML={{ __html: MOTIFS[name] ?? MOTIFS.star! }} />;
}

export const paletteVars = (p: Palette) => ({ "--bg": p.bg, "--bg2": p.bg2, "--surface": p.surface, "--ink": p.ink, "--soft": p.soft, "--a": p.a, "--b": p.b, "--c": p.c, "--on-a": onColor(p.a) }) as React.CSSProperties;
const themeOf = (key: string) => THEMES.find((t) => t.key === key) ?? THEMES[0]!;

const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

/**
 * Cover picture for an activity. The arrangement comes from what the thing is
 * (a folded card, answer pills, a fan of cards, a print, chat bubbles), the drawing from its motifs.
 */
export function Cover({ activity, className = "", wide = false }: { activity: Pick<Activity, "key" | "engine" | "motifs" | "theme" | "celebration">; className?: string; wide?: boolean }) {
  const t = themeOf(activity.theme);
  const [m1, m2, m3] = [activity.motifs[0]!, activity.motifs[1] ?? activity.motifs[0]!, activity.motifs[2] ?? activity.motifs[0]!];
  const h = hash(activity.key);
  const tilt = (h % 9) - 4;
  const shape = activity.celebration ? "festival" : activity.engine;
  const put = (name: string, x: number, y: number, s: number, rot = 0) => <g key={`${name}${x}${y}`} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s / 100}) translate(-50 -50)`} dangerouslySetInnerHTML={{ __html: MOTIFS[name] ?? "" }} />;
  return (
    <svg viewBox={wide ? "0 30 320 180" : "0 0 320 240"} preserveAspectRatio="xMidYMid slice" className={className} style={paletteVars(t.palette)} aria-hidden="true">
      <rect width="320" height="240" fill="var(--bg)" />
      {h % 3 === 0 && <path d="M0 240V150L320 60v180Z" fill="var(--bg2)" />}
      {h % 3 === 1 && <circle cx="250" cy="190" r="130" fill="var(--bg2)" />}
      {h % 3 === 2 && <path d="M160 0 320 120 160 240 0 120Z" fill="var(--bg2)" />}
      {shape === "greeting" && <g transform={`rotate(${tilt} 160 120)`}>
        <path d="M92 46 160 32v176l-68 14Z" fill="var(--a)" /><path d="M160 32l76 14v176l-76-14Z" fill="var(--surface)" />
        {put(m1, 196, 112, 82)}<path d="M176 172l42 8M176 186l28 5" stroke="var(--soft)" strokeWidth="4" strokeLinecap="round" />{put(m2, 126, 126, 46)}</g>}
      {shape === "quiz" && <g transform={`rotate(${tilt} 160 120)`}>
        {put(m1, 112, 88, 112, -6)}
        {[0, 1, 2].map((i) => <g key={i}><rect x={150 + i * 6} y={64 + i * 46} width={128} height={34} rx={17} fill={i === h % 3 ? "var(--a)" : "var(--surface)"} /><circle cx={170 + i * 6} cy={81 + i * 46} r={8} fill={i === h % 3 ? "var(--surface)" : "var(--b)"} /><path d={`M${188 + i * 6} ${81 + i * 46}h${50 + ((h >> i) % 3) * 12}`} stroke={i === h % 3 ? "var(--on-a)" : "var(--ink)"} strokeWidth="5" strokeLinecap="round" opacity=".75" /></g>)}
        {put(m2, 84, 184, 56, 8)}</g>}
      {shape === "game" && <g transform="translate(160 236)">
        {[-26, 0, 26].map((a, i) => <g key={a} transform={`rotate(${a + tilt / 2})`}><rect x="-46" y="-196" width="92" height="134" rx="12" fill={["var(--b)", "var(--surface)", "var(--c)"][i]} stroke="var(--ink)" strokeWidth="3" />{put([m2, m1, m3][i]!, 0, -130, i === 1 ? 66 : 52)}</g>)}</g>}
      {shape === "studio" && <g>
        <g transform={`rotate(${-7 + tilt} 130 120)`}><rect x="66" y="42" width="128" height="150" rx="4" fill="var(--surface)" /><rect x="76" y="52" width="108" height="104" fill="var(--b)" />{put(m1, 130, 104, 84)}<path d="M94 174h72" stroke="var(--soft)" strokeWidth="5" strokeLinecap="round" /></g>
        {put(m2, 226, 84, 74, 10)}{put(m3, 226, 176, 60, -8)}<rect x="104" y="32" width="54" height="18" fill="var(--c)" opacity=".85" transform="rotate(-10 130 40)" /></g>}
      {shape === "board" && <g>
        <path d="M44 58h150a16 16 0 0 1 16 16v34a16 16 0 0 1-16 16H92l-26 20v-20H44a16 16 0 0 1-16-16V74a16 16 0 0 1 16-16Z" fill="var(--surface)" /><path d="M126 138h136a16 16 0 0 1 16 16v26a16 16 0 0 1-16 16h-8v18l-24-18H126a16 16 0 0 1-16-16v-26a16 16 0 0 1 16-16Z" fill="var(--a)" />
        {put(m1, 66, 90, 48)}<path d="M102 82h84M102 98h50" stroke="var(--soft)" strokeWidth="6" strokeLinecap="round" />{put(m2, 252, 72, 86, 8)}<path d="M136 160h84M136 176h52" stroke="var(--on-a)" strokeWidth="6" strokeLinecap="round" opacity=".85" /></g>}
      {shape === "festival" && <g>{put(m1, 160, 126, 150)}{put(m2, 58, 70, 62, -10)}{put(m3, 264, 72, 62, 10)}{put(m3, 48, 190, 40, 12)}{put(m2, 276, 186, 40, -12)}</g>}
    </svg>
  );
}
export const activityVars = (theme: string) => paletteVars(themeOf(theme).palette);

/** The Funora mark: a paper kite made of four tissue triangles. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 44" className={className} aria-hidden="true">
      <path d="M20 2 36 18H20Z" fill="#FFB81C" /><path d="M20 2 4 18h16Z" fill="#E8276A" /><path d="M4 18 20 34V18Z" fill="#0B8FD6" /><path d="M36 18 20 34V18Z" fill="#1FA36B" />
      <path d="M20 34c-5 3 5 5 0 9" fill="none" stroke="#2A1650" strokeWidth="2.200" strokeLinecap="round" />
    </svg>
  );
}
