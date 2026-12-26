"use client";
import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import type { Design, Theme } from "@/types";
import { EFFECTS, FONTS, MUSIC, REFLECTIVE_EFFECTS } from "@/content/themes";
import { LAYOUTS } from "@/engines/fields";
import { Motif, paletteVars } from "@/components/art/art";
import { MOTIF_NAMES } from "@/components/art/motifs";
import { POS_LABELS } from "@/components/creation/parts";
import { contrast } from "@/lib/look";
import { Field, type FieldCtx } from "./fields";

const H = ({ children }: { children: React.ReactNode }) => <h3 className="mb-2 text-lg">{children}</h3>;
export function ThemeSwatch({ theme, on, onClick, label }: { theme: Theme; on: boolean; onClick: () => void; label?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`rounded-2xl border-[3px] p-1 text-left ${on ? "border-pink" : "border-transparent hover:border-line"}`}>
      <svg viewBox="0 0 120 76" className="w-full rounded-xl" style={paletteVars(theme.palette)} aria-hidden="true"><rect width="120" height="76" fill="var(--bg)" /><path d="M120 0v76H40Z" fill="var(--bg2)" /><rect x="24" y="14" width="56" height="48" rx="6" fill="var(--surface)" /><path d="M34 28h36" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" /><path d="M34 39h28M34 48h20" stroke="var(--soft)" strokeWidth="3" strokeLinecap="round" /><circle cx="94" cy="22" r="8" fill="var(--a)" /><circle cx="94" cy="42" r="8" fill="var(--b)" /><circle cx="94" cy="62" r="8" fill="var(--c)" /></svg>
      <span className="block px-1 pt-1 text-sm font-bold leading-tight">{label ?? theme.name}</span>
    </button>
  );
}

export function DesignPanel({ design, set, themes, modeKey, motifs, ctx, reflective }: { design: Design; set: (p: Partial<Design>, tag?: string) => void; themes: Theme[]; modeKey: string; motifs: string[]; ctx: FieldCtx; reflective: boolean }) {
  const [all, setAll] = useState(false), [sel, setSel] = useState(0);
  const theme = themes.find((t) => t.key === design.theme) ?? themes[0]!;
  const palette = themes.find((t) => t.key === design.palette)?.palette ?? theme.palette;
  const layouts = LAYOUTS[modeKey];
  const lowContrast = design.textColor && contrast(design.textColor, palette.surface) < 3;
  const effects = reflective ? EFFECTS.filter((e) => REFLECTIVE_EFFECTS.includes(e.value)) : EFFECTS;
  const sticker = design.stickers[sel];
  const setSticker = (p: object) => set({ stickers: design.stickers.map((x, i) => (i === sel ? { ...x, ...p } : x)) });
  return (
    <div className="grid gap-7">
      <section><H>Theme</H><div className="grid grid-cols-3 gap-1.5">{themes.map((t) => <ThemeSwatch key={t.key} theme={t} on={design.theme === t.key} onClick={() => set({ theme: t.key, palette: null, font: null, effect: reflective ? design.effect : t.effect })} />)}</div></section>
      {layouts && <section><H>Layout</H><div className="flex flex-wrap gap-2">{layouts.map((l) => <button key={l.value} type="button" aria-pressed={design.layout === l.value} className={`btn btn-sm ${design.layout === l.value ? "bg-ink text-white" : "btn-quiet"}`} onClick={() => set({ layout: l.value })}>{l.label}</button>)}</div></section>}
      <section><H>Colours</H><p className="hint mb-2">Borrow another theme&apos;s colours and keep this one&apos;s frame and pattern.</p><div className="flex flex-wrap gap-2">{themes.map((t) => { const on = (design.palette ?? design.theme) === t.key; return <button key={t.key} type="button" aria-pressed={on} aria-label={`${t.name} colours`} title={t.name} onClick={() => set({ palette: t.key === design.theme ? null : t.key, textColor: null, bgColor: null })} className={`flex size-12 overflow-hidden rounded-xl border-[3px] ${on ? "border-pink" : "border-line"}`}>{[t.palette.bg, t.palette.a, t.palette.b].map((x, i) => <span key={i} className="h-full flex-1" style={{ background: x }} />)}</button>; })}</div>
        <div className="mt-4 grid grid-cols-2 gap-3">{([["textColor", "Text colour", palette.ink], ["bgColor", "Background", palette.bg]] as const).map(([k, l, d]) => <div key={k}><label className="label" htmlFor={k}>{l}</label><div className="flex items-center gap-2"><input id={k} type="color" className="h-11 w-14 rounded-lg border-2 border-line bg-white p-1" value={design[k] ?? d} onChange={(e) => set({ [k]: e.target.value }, k)} />{design[k] && <button type="button" className="btn btn-quiet btn-sm" onClick={() => set({ [k]: null })}>Reset</button>}</div></div>)}</div>
        {lowContrast && <p className="err mt-2" role="status">This text colour is hard to read on the card. Try a darker or lighter one.</p>}</section>
      <section><H>Lettering</H><div className="grid grid-cols-2 gap-2">{FONTS.map((f) => { const on = (design.font ?? theme.font) === f.key; return <button key={f.key} type="button" aria-pressed={on} onClick={() => set({ font: f.key })} className={`rounded-xl border-[3px] px-3 py-2 text-left ${on ? "border-pink" : "border-line"}`}><span className="block truncate text-xl" style={{ fontFamily: f.display }}>{f.indic ? "Aa नमस्ते" : "Aa Hello"}</span><span className="text-sm">{f.name}</span></button>; })}</div>
        <label className="label mt-4" htmlFor="scale">Text size</label><input id="scale" type="range" min={0.8} max={1.4} step={0.05} value={design.scale} onChange={(e) => set({ scale: Number(e.target.value) }, "scale")} className="w-full accent-pink" /></section>
      <section><H>Movement and sound</H><div className="grid grid-cols-2 gap-3"><div><label className="label" htmlFor="fx">Animation</label><select id="fx" className="field" value={design.effect} onChange={(e) => set({ effect: e.target.value })}>{effects.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}</select></div><div><label className="label" htmlFor="mus">Music</label><select id="mus" className="field" value={design.music} onChange={(e) => set({ music: e.target.value })}>{MUSIC.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}</select></div></div><p className="hint mt-2">Music starts only when the reader taps the button.</p></section>
      <section><H>Stickers</H>
        {design.stickers.length > 0 && <div className="mb-3 rounded-2xl bg-mist p-3"><div className="flex flex-wrap gap-2">{design.stickers.map((x, i) => <button key={i} type="button" aria-pressed={i === sel} onClick={() => setSel(i)} aria-label={`Sticker ${i + 1}: ${x.motif}`} className={`size-14 rounded-xl border-[3px] bg-white p-1 ${i === sel ? "border-pink" : "border-transparent"}`} style={paletteVars(palette)}><Motif name={x.motif} /></button>)}</div>
          {sticker && <div className="mt-3 flex flex-wrap items-end gap-3"><div className="grid grid-cols-3 gap-1" role="group" aria-label="Sticker position">{POS_LABELS.map((l, p) => <button key={l} type="button" aria-label={l} aria-pressed={sticker.pos === p} onClick={() => setSticker({ pos: p })} className={`size-8 rounded-md border-2 ${sticker.pos === p ? "border-pink bg-pink" : "border-line bg-white"}`} />)}</div><label className="flex-1 basis-32"><span className="label">Size</span><input type="range" min={0.5} max={2} step={0.1} value={sticker.size} onChange={(e) => setSticker({ size: Number(e.target.value) })} className="w-full accent-pink" /></label><button type="button" className="btn btn-danger btn-sm" onClick={() => { set({ stickers: design.stickers.filter((_, i) => i !== sel) }); setSel(0); }}><X size={16} />Remove</button></div>}</div>}
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-7" style={paletteVars(palette)}>{(all ? MOTIF_NAMES : [...new Set([...motifs, "star", "heart", "flower", "balloon", "marigold", "confetti", "kite", "crown", "music", "sun", "moon"])].slice(0, 14)).map((m) => <button key={m} type="button" disabled={design.stickers.length >= 9} aria-label={`Add ${m} sticker`} onClick={() => { const free = [0, 2, 6, 8, 1, 7, 3, 5, 4].find((p) => !design.stickers.some((x) => x.pos === p)) ?? 0; set({ stickers: [...design.stickers, { motif: m, pos: free, size: 1 }] }); setSel(design.stickers.length); }} className="aspect-square rounded-xl bg-[var(--bg)] p-1.5 hover:brightness-95 disabled:opacity-40"><Motif name={m} /></button>)}</div>
        <button type="button" className="link mt-2" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${MOTIF_NAMES.length}`}</button></section>
      <section><H><span className="inline-flex items-center gap-2"><ImagePlus size={18} />Background photo</span></H><Field f={{ key: "bgImage", label: "Fills the page behind your card", type: "image" }} value={design.bgImage ?? ""} onChange={(v) => set({ bgImage: (v as string) || null })} ctx={ctx} /></section>
    </div>
  );
}
