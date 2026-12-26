"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Motif } from "@/components/art/art";
import { tellStory, type StoryParts } from "@/content/stories";
import { formatDate } from "@/lib/dates";
import type { EngineProps } from "./view";
import { useLive } from "./context";
import { Photo, rows, s, strs } from "./parts";

const Center = ({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) => <div className="flex flex-1 flex-col justify-center px-4 py-14"><div data-export className={`mx-auto w-full p-2 ${wide ? "max-w-2xl" : "max-w-lg"}`}>{children}</div></div>;

function Chat({ content }: EngineProps) {
  return <Center><div className="overflow-hidden rounded-[26px] border-[5px] border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)]">
    <div className="flex items-center gap-3 bg-[var(--a)] px-4 py-3 text-[var(--on-a)]"><ChevronLeft size={20} aria-hidden="true" />{s(content.photo) ? <Photo src={s(content.photo)} className="size-11 rounded-xl" /> : <span className="disp grid size-11 place-items-center rounded-xl bg-[var(--surface)] text-xl text-[var(--ink)]">{[...s(content.name)][0]}</span>}<div className="min-w-0"><p className="truncate font-bold leading-tight">{s(content.name)}</p><p className="truncate text-[.85em]">{s(content.status)}</p></div></div>
    <ol className="grid gap-2.5 px-3 py-5">{rows(content.messages).map((m) => <li key={m.id} className={`flex ${m.side === "me" ? "justify-end" : ""}`}><div className={`max-w-[80%] px-4 py-2 ${m.side === "me" ? "rounded-2xl rounded-tr-none bg-[var(--c)] text-[var(--on-c)]" : "rounded-2xl rounded-tl-none border-2 border-[color-mix(in_srgb,var(--ink)_18%,transparent)]"}`}><p className="txt">{m.text}</p>{m.time && <p className="text-right text-[.75em] opacity-85">{m.time}</p>}</div></li>)}</ol>
    <p className="bg-[var(--b)] px-3 py-1.5 text-center text-[.85em] font-bold text-[var(--on-b)]">Made-up chat, created on Funora</p>
  </div></Center>;
}

function Collage({ content }: EngineProps) {
  const { mode } = useLive();
  const p = strs(content.photos), style = s(content.style);
  const cap = <div className="mt-4 text-center"><p className="disp t-lg">{s(content.caption)}</p><p>{s(content.date)}</p></div>;
  const slots: (string | null)[] = p.length ? p : mode === "live" ? [] : [null, null, null, null];
  const Pic = ({ x, i, className = "" }: { x: string | null; i: number; className?: string }) => x ? <Photo src={x} className={className} /> : <div className={`grid place-items-center bg-[var(${["--b", "--c", "--a", "--bg2"][i % 4]})] ${className}`}><Motif name={["photo", "camera", "mountain", "sun"][i % 4]!} className="w-1/2" /></div>;
  if (style === "strip") return <Center><div className="mx-auto w-3/5 -rotate-2 bg-[var(--surface)] p-3 text-[var(--ink)]"><div className="grid gap-3">{slots.slice(0, 4).map((x, i) => <Pic key={i} x={x} i={i} className="aspect-[4/3] w-full" />)}</div>{cap}</div></Center>;
  if (style === "polaroid") return <Center wide><div className="flex flex-wrap justify-center gap-2">{slots.map((x, i) => <div key={i} className="w-[46%] max-w-60 bg-white p-2 pb-8 shadow-[0_3px_10px_rgb(0_0_0/.18)]" style={{ rotate: `${[-5, 4, 3, -4, 6, -2, 2, -6, 4][i]}deg`, marginTop: i > 1 ? -14 : 0 }}><Pic x={x} i={i} className="aspect-square w-full" /></div>)}</div>{cap}</Center>;
  if (style === "feature") return <Center wide><div className="grid gap-2"><Pic x={slots[0] ?? null} i={0} className="aspect-[4/3] w-full rounded-2xl" /><div className="grid grid-cols-4 gap-2">{slots.slice(1).map((x, i) => <Pic key={i} x={x} i={i + 1} className="aspect-square w-full rounded-xl" />)}</div></div>{cap}</Center>;
  const cols = slots.length <= 1 ? 1 : slots.length <= 4 ? 2 : 3;
  return <Center wide><div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>{slots.map((x, i) => <Pic key={i} x={x} i={i} className={`w-full rounded-xl ${slots.length % cols && i === 0 ? "col-span-full aspect-[2/1]" : "aspect-square"}`} />)}</div>{cap}</Center>;
}

function Award({ content }: EngineProps) {
  const style = s(content.style);
  if (style === "certificate") return <Center wide><div className="frame-double grid min-h-[70cqi] place-items-center bg-[var(--surface)] px-[9%] py-[9%] text-center text-[var(--ink)]"><div className="w-full"><p className="disp t-lg text-[var(--a)]">{s(content.award)}</p><p className="mt-[3%]">Presented to</p><p className="disp t-xl my-[1%] border-b-2 border-[var(--b)] pb-1">{s(content.name)}</p><p className="txt mx-auto mt-[3%] max-w-[46ch]">{s(content.reason)}</p><div className="mt-[7%] flex items-end justify-between gap-4 text-[.92em]"><div className="flex-1 border-t border-current pt-1">{s(content.date)}</div><Motif name="ribbon" className="w-[14%] shrink-0" /><div className="flex-1 border-t border-current pt-1">{s(content.from)}</div></div></div></div></Center>;
  return <Center><div className="text-center"><Motif name={style === "trophy" ? "trophy" : "ribbon"} className="mx-auto w-3/5" /><p className="disp t-xl mt-3">{s(content.award)}</p><div className="sheet mt-5"><p>goes to</p><p className="disp t-lg text-[var(--a)]">{s(content.name)}</p><p className="txt mt-2">{s(content.reason)}</p></div><p className="mt-4 font-bold">{s(content.from)}</p><p>{s(content.date)}</p></div></Center>;
}

const graphemes = (x: string) => ("Segmenter" in Intl ? [...new Intl.Segmenter("mr", { granularity: "grapheme" }).segment(x)].map((g) => g.segment) : [...x]);
function NameArt({ content }: EngineProps) {
  const letters = graphemes(s(content.name).trim()).filter((x) => x.trim()), style = s(content.style), n = Math.max(1, letters.length);
  const per = n <= 5 ? n : n <= 10 ? Math.ceil(n / 2) : Math.ceil(n / 3), size = `${Math.min(26, (84 - 1.2 * per) / per)}cqi`;
  const fill = (i: number) => ["--a", "--b", "--c"][i % 3];
  const line = s(content.line) && <p className="disp t-md mt-6 text-center">{s(content.line)}</p>;
  if (style === "outline") return <Center wide><p className="disp break-words text-center" style={{ fontSize: `${Math.min(34, 120 / n)}cqi`, lineHeight: 1.1, color: "transparent", WebkitTextStroke: ".035em var(--a)", filter: "drop-shadow(.045em .045em 0 var(--b))" }}>{s(content.name)}</p>{line}</Center>;
  return <Center wide><div className="flex flex-wrap justify-center" style={{ gap: "1.2cqi" }} role="img" aria-label={s(content.name)}>{letters.map((x, i) => (
    <span key={i} className="relative grid place-items-center" style={{ width: size, height: style === "garland" ? `calc(${size} * 1.25)` : size, translate: style === "garland" ? `0 ${Math.sin(((i % per) / Math.max(1, per - 1)) * Math.PI) * 5}cqi` : undefined, rotate: style === "blocks" ? `${((i * 37) % 13) - 6}deg` : undefined }}>
      {style === "kites" && <svg viewBox="0 0 100 100" className="absolute inset-0"><path d="M50 0 100 50 50 100 0 50Z" fill={`var(${fill(i)})`} /><path d="M50 0v100L0 50Z" fill="#fff" opacity=".2" /></svg>}
      {style === "blocks" && <span className="absolute inset-0 rounded-[14%]" style={{ background: `var(${fill(i)})` }} />}
      {style === "garland" && <><span className="absolute inset-x-[-.6cqi] top-0 h-[3px] bg-[var(--page-ink)]" /><svg viewBox="0 0 100 125" className="absolute inset-0"><path d="M4 2h92v84L50 123 4 86Z" fill={`var(${fill(i)})`} /></svg></>}
      <span className="disp relative" style={{ fontSize: `calc(${size} * ${style === "kites" ? 0.44 : 0.6})`, color: `var(--on-${fill(i)!.slice(2)})`, lineHeight: 1 }}>{x}</span>
    </span>))}</div>{line}</Center>;
}

function Lines({ content, look }: EngineProps) {
  const { activity } = useLive();
  return <Center><div className={`sheet text-center frame-${look.frame}`}>{s(content.photo) ? <Photo src={s(content.photo)} className="mx-auto aspect-square w-2/5 rounded-full border-4 border-[var(--b)]" /> : <Motif name={activity.motifs[0]!} className="mx-auto w-2/5" />}<p className="disp t-lg mt-5">{s(content.line)}</p>{s(content.from) && <p className="mt-5">{s(content.from)}</p>}</div></Center>;
}

function Book({ content }: EngineProps) {
  const pages = rows(content.pages), style = s(content.style);
  const [i, setI] = useState(-1);
  const cover = <header className="px-5 pb-10 pt-16 text-center"><Photo src={s(content.photo)} className="mx-auto mb-6 aspect-[4/3] w-full max-w-md rotate-1 border-[10px] border-white" /><h1 className="disp t-xl">{s(content.title)}</h1><p className="t-md mt-2">{s(content.subtitle)}</p></header>;
  if (style === "timeline") return <div>{cover}<ol className="relative mx-auto max-w-2xl px-5 pb-16 pl-12 before:absolute before:bottom-16 before:left-[26px] before:top-0 before:w-1 before:rounded before:bg-[var(--a)]">{pages.map((p) => <li key={p.id} className="relative mb-9"><span className="absolute -left-[33px] top-1.5 size-6 rounded-full border-4 border-[var(--a)] bg-[var(--surface)]" />{p.date && <p className="font-bold">{p.date}</p>}<div className="sheet mt-2"><Photo src={p.photo} className="mb-4 aspect-[16/10] w-full rounded-xl" /><h2 className="disp t-md">{p.title}</h2><p className="txt mt-1">{p.text}</p></div></li>)}</ol></div>;
  if (style === "book") {
    const p = pages[i];
    return <div className="flex flex-1 flex-col justify-center px-4 py-10"><AnimatePresence mode="wait" initial={false}><motion.div key={i} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.22 }}>{!p ? cover : <article className="sheet mx-auto max-w-lg"><Photo src={p.photo} className="mb-5 aspect-[4/3] w-full rounded-lg" /><p className="font-bold">{p.date}</p><h2 className="disp t-lg mt-1">{p.title}</h2><p className="txt mt-3">{p.text}</p></article>}</motion.div></AnimatePresence><Pager i={i + 1} n={pages.length + 1} set={(x) => setI(x - 1)} /></div>;
  }
  return <div>{cover}<div className="mx-auto grid max-w-3xl gap-12 px-5 pb-16">{pages.map((p, k) => <article key={p.id} className={`relative bg-white p-5 text-[#2a1650] shadow-[0_4px_14px_rgb(0_0_0/.14)] ${k % 2 ? "rotate-1 @2xl:ml-14" : "-rotate-1 @2xl:mr-14"}`}><span className="absolute -top-3 left-1/2 h-7 w-28 -translate-x-1/2 -rotate-3 opacity-90" style={{ background: "repeating-linear-gradient(60deg, var(--b) 0 8px, var(--a) 8px 14px)" }} /><Photo src={p.photo} className="mb-4 aspect-[4/3] w-full" />{p.date && <p className="font-bold">{p.date}</p>}<h2 className="disp t-md">{p.title}</h2><p className="txt mt-1" style={{ fontFamily: "'Kalam', var(--body)" }}>{p.text}</p></article>)}</div></div>;
}
const Pager = ({ i, n, set }: { i: number; n: number; set: (x: number) => void }) => <nav className="mt-7 flex items-center justify-center gap-5 no-print" aria-label="Pages"><button type="button" className="cbtn !px-3" disabled={i <= 0} onClick={() => set(i - 1)} aria-label="Previous"><ChevronLeft /></button><span className="font-bold tabular-nums">{i + 1} / {n}</span><button type="button" className="cbtn !px-3" disabled={i >= n - 1} onClick={() => set(i + 1)} aria-label="Next"><ChevronRight /></button></nav>;

function Story({ content }: EngineProps) {
  const f = Object.fromEntries(["a", "b", "where", "when", "first", "habit", "joke", "dream"].map((k) => [k, s(content[k])])) as unknown as StoryParts;
  const { title, paragraphs } = tellStory(s(content.style), f);
  return <article className="mx-auto w-full max-w-2xl px-4 py-16"><header className="mb-8 text-center"><Photo src={s(content.photo)} className="mx-auto mb-6 aspect-[4/3] w-full max-w-md rounded-2xl border-8 border-[var(--surface)]" />{!s(content.photo) && <Motif name={{ news: "speech", fairytale: "crown" }[s(content.style)] ?? "clapper"} className="mx-auto w-28" />}<h1 className="disp t-xl mt-3">{title}</h1></header><div className="sheet grid gap-4">{paragraphs.map((p, i) => <p key={i} className={i === 0 ? "t-md" : ""}>{p}</p>)}</div></article>;
}

function Wrapped({ content }: EngineProps) {
  const { activity } = useLive();
  const [i, setI] = useState(0);
  const names = `${s(content.a)} + ${s(content.b)}`, tone = ["--a", "--c", "--b"];
  const slides: React.ReactNode[] = [
    <div key="t"><Photo src={s(content.photo)} className="mx-auto mb-5 aspect-square w-1/2 rounded-full border-8 border-[var(--surface)]" />{!s(content.photo) && <Motif name={activity.motifs[0]!} className="mx-auto w-2/5" />}<p className="disp t-xl mt-3">{s(content.title)}</p><p className="t-md mt-2 font-bold">{names}</p><p className="t-md">{s(content.year)}</p></div>,
    ...rows(content.stats).map((x) => <div key={x.id}><p className="disp" style={{ fontSize: `${Math.min(34, 130 / Math.max(2, x.value!.length))}cqi`, lineHeight: 1 }}>{x.value}</p><p className="t-md mt-4 font-bold">{x.label}</p></div>),
    ...(s(content.song) ? [<div key="s"><Motif name="music" className="mx-auto w-1/3" /><p className="t-md mt-4">Our song</p><p className="disp t-lg">{s(content.song)}</p></div>] : []),
    ...(s(content.best) ? [<div key="b"><Motif name="star" className="mx-auto w-1/3" /><p className="t-md mt-4">Best moment</p><p className="disp t-md mt-1">{s(content.best)}</p></div>] : []),
    <div key="e"><Motif name={activity.motifs[2]!} className="mx-auto w-1/3" /><p className="disp t-xl mt-4">{s(content.closing)}</p><p className="t-md mt-3 font-bold">{names}</p></div>,
  ];
  const k = Math.min(i, slides.length - 1), t = tone[k % 3]!;
  return <div className="flex flex-1 flex-col justify-center px-4 py-8"><AnimatePresence mode="wait" initial={false}><motion.div key={k} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.2 }} className="mx-auto grid aspect-[9/13] w-full max-w-md place-items-center rounded-[30px] p-7 text-center" style={{ background: `var(${t})`, color: `var(--on-${t.slice(2)})` }}><div className="w-full">{slides[k]}</div></motion.div></AnimatePresence><Pager i={k} n={slides.length} set={setI} /></div>;
}

function Letters({ content }: EngineProps) {
  const { t, today } = useLive();
  const [open, setOpen] = useState<string | null>(null);
  const letters = rows(content.letters), cur = letters.find((l) => l.id === open);
  const locked = (d?: string) => !!d && d > today;
  if (cur) return <div className="flex flex-1 flex-col justify-center px-4 py-14"><article className="sheet pop mx-auto w-full max-w-lg !rounded-md"><p className="font-bold">Open when {cur.label}</p><Photo src={cur.photo} className="my-4 aspect-[4/3] w-full rounded" /><p className="txt mt-3" style={{ fontFamily: "'Kalam', var(--body)" }}>{cur.text}</p><p className="disp t-md mt-5 text-right">{s(content.from)}</p></article><button type="button" className="cbtn alt mx-auto mt-6" onClick={() => setOpen(null)}>{t.back}</button></div>;
  return <div className="mx-auto w-full max-w-3xl px-4 py-16"><header className="mb-8 text-center"><h1 className="disp t-xl">{s(content.title)}</h1><p className="txt t-md mt-2">{s(content.intro)}</p></header><ul className="grid gap-4 @2xl:grid-cols-2">{letters.map((l, i) => { const lock = locked(l.unlockOn); return <li key={l.id}><button type="button" disabled={lock} onClick={() => setOpen(l.id)} className="relative block aspect-[3/2] w-full overflow-hidden rounded-xl bg-[var(--surface)] text-[var(--ink)] transition-transform hover:enabled:-translate-y-1 disabled:opacity-80"><svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full" aria-hidden="true"><path d="M0 0h300v12L150 96 0 12Z" fill={`var(${["--a", "--b", "--c"][i % 3]})`} /></svg><span className="absolute inset-x-4 bottom-4 text-center"><span className="block text-[.95em]">Open when</span><span className="disp t-md block">{l.label}</span>{lock && <span className="mt-1 inline-flex items-center gap-1 text-[.9em] font-bold"><Lock size={14} />{t.sealed} {formatDate(l.unlockOn!)}</span>}</span></button></li>; })}</ul></div>;
}

const Quote = ({ content, design, look }: EngineProps) => <Center><figure className={`sheet frame-${look.frame} ${design.layout === "left" ? "" : "text-center"}`}><Motif name="quote" className={`w-16 ${design.layout === "left" ? "" : "mx-auto"}`} /><blockquote className={`disp mt-4 ${s(content.quote).length > 140 ? "t-md" : "t-lg"}`}>{s(content.quote)}</blockquote>{s(content.author) && <figcaption className="mt-5">{s(content.author)}</figcaption>}</figure></Center>;

function PhotoCard({ content, design }: EngineProps) {
  const { activity } = useLive();
  const photo = s(content.photo), over = design.layout === "overlay" && !!photo;
  const words = <><p className="disp t-lg">{s(content.headline)}</p><p className="txt mt-2">{s(content.message)}</p>{s(content.from) && <p className="mt-3 font-bold">{s(content.from)}</p>}</>;
  if (over) return <Center><div className="relative overflow-hidden rounded-3xl"><Photo src={photo} className="aspect-[4/5] w-full" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/60 to-transparent p-6 pt-20 text-white">{words}</div></div></Center>;
  return <Center><div className="overflow-hidden rounded-3xl bg-[var(--surface)] text-[var(--ink)]">{photo ? <Photo src={photo} className="aspect-square w-full" /> : <div className="relative grid aspect-square place-items-center overflow-hidden bg-[var(--b)]"><Motif name={activity.motifs[0]!} className="w-3/5" /><Motif name={activity.motifs[1]!} className="absolute bottom-[4%] left-[4%] w-1/5" /><Motif name={activity.motifs[2]!} className="absolute right-[4%] top-[4%] w-1/5" /></div>}<div className="p-6 text-center">{words}</div></div></Center>;
}

const MODES = { chat: Chat, collage: Collage, award: Award, nameart: NameArt, lines: Lines, book: Book, story: Story, wrapped: Wrapped, letters: Letters, quote: Quote, photocard: PhotoCard } as Record<string, (p: EngineProps) => React.ReactNode>;
export default function StudioEngine(p: EngineProps) { const M = MODES[useLive().activity.mode] ?? Quote; return <M {...p} />; }
