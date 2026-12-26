"use client";
import { useEffect, useRef, useState } from "react";
import { Music, Square } from "lucide-react";
import type { ContentValue, Design, ListItem, Question } from "@/types";
import { Motif } from "@/components/art/art";
import { useLive, type ResponseKind, type SubmitInput, type SubmitResult } from "./context";

export const s = (v: ContentValue | undefined): string => (typeof v === "string" ? v : "");
export const rows = (v: ContentValue | undefined): ListItem[] => (Array.isArray(v) ? (v as ListItem[]) : []);
export const strs = (v: ContentValue | undefined): string[] => (Array.isArray(v) ? (v as string[]) : []);
export const qs = (v: ContentValue | undefined): Question[] => (Array.isArray(v) ? (v as Question[]) : []);

export const mediaUrl = (ref: string) => `/api/media/${ref.replace("asset:", "")}`;
export function Photo({ src, alt = "", className = "", style }: { src?: string; alt?: string; className?: string; style?: React.CSSProperties }) {
  if (!src) return null;
  return <img src={mediaUrl(src)} alt={alt} loading="lazy" decoding="async" className={`object-cover ${className}`} style={style} />;
}

/** Tiled page pattern, drawn as an inline SVG so it recolours with the theme. */
export function Pattern({ name }: { name: string }) {
  const id = `pt-${name}`;
  /* eslint-disable react/jsx-key -- pairs of [size, drawing], not a rendered list */
  const tiles: Record<string, [number, React.ReactNode]> = {
    kites: [140, <><path d="M35 10 60 35 35 60 10 35Z" fill="var(--b)" /><path d="M105 80l25 25-25 25-25-25Z" fill="var(--c)" /></>],
    petals: [90, <><ellipse cx="20" cy="24" rx="7" ry="13" fill="var(--b)" transform="rotate(30 20 24)" /><ellipse cx="64" cy="62" rx="6" ry="11" fill="var(--c)" transform="rotate(-40 64 62)" /></>],
    jaali: [56, <path d="M28 0 56 28 28 56 0 28ZM28 12 44 28 28 44 12 28Z" fill="none" stroke="var(--b)" strokeWidth="1.500" />],
    dots: [44, <><circle cx="10" cy="10" r="5" fill="var(--b)" /><circle cx="32" cy="32" r="5" fill="var(--c)" /></>],
    confetti: [110, <><rect x="14" y="18" width="7" height="14" fill="var(--a)" transform="rotate(30 17 25)" /><circle cx="70" cy="24" r="5" fill="var(--b)" /><rect x="50" y="70" width="7" height="14" fill="var(--c)" transform="rotate(-35 53 77)" /><path d="M84 76c5-6 9 4 14-2" stroke="var(--b)" strokeWidth="4" fill="none" /></>],
    flowers: [120, <>{[[30, 32], [90, 92]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-10" rx="6" ry="9" fill="var(--b)" transform={`rotate(${a})`} />)}<circle r="5" fill="var(--a)" /></g>)}</>],
    rangoli: [150, <g transform="translate(75 75)">{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M0-58c10 14 10 26 0 38-10-12-10-24 0-38Z" fill="var(--b)" transform={`rotate(${a})`} />)}<circle r="9" fill="var(--b)" /></g>],
    speed: [120, <path d="M0 20h60M80 44h40M20 72h70M0 100h36M70 108h50" stroke="var(--surface)" strokeWidth="5" strokeLinecap="round" />],
    lines: [36, <path d="M0 35h36" stroke="var(--c)" strokeWidth="1.500" />],
    stars: [130, <>{[[20, 30, 3], [70, 14, 2], [104, 60, 3.5], [44, 88, 2], [88, 112, 2.5]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="var(--b)" />)}</>],
    snow: [100, <>{[[20, 24], [72, 60]].map(([x, y]) => <path key={x} d={`M${x} ${y! - 9}v18M${x! - 8} ${y! - 4}l16 9M${x! - 8} ${y! + 5}l16-9`} stroke="var(--surface)" strokeWidth="2" strokeLinecap="round" />)}</>],
  };
  /* eslint-enable react/jsx-key */
  if (name === "rays") return <svg className="absolute inset-0 h-full w-full -z-10" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" opacity=".35">{Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 0-18-220H18Z" fill="var(--surface)" transform={`rotate(${i * 30})`} />)}</svg>;
  const tile = tiles[name];
  if (!tile) return null;
  return <svg className="absolute inset-0 h-full w-full -z-10" aria-hidden="true" opacity={name === "stars" || name === "snow" ? 0.45 : 0.24}><defs><pattern id={id} width={tile[0]} height={tile[0]} patternUnits="userSpaceOnUse">{tile[1]}</pattern></defs><rect width="100%" height="100%" fill={`url(#${id})`} /></svg>;
}

const FX: Record<string, { motif: string | string[]; n: number; anim: string; size: [number, number]; dur: [number, number] }> = {
  confetti: { motif: "confetti", n: 14, anim: "fall", size: [40, 80], dur: [7, 13] }, hearts: { motif: "heart", n: 12, anim: "rise", size: [14, 34], dur: [9, 16] },
  petals: { motif: "rosepetal", n: 16, anim: "fall", size: [12, 24], dur: [10, 18] }, marigold: { motif: "marigold", n: 13, anim: "fall", size: [16, 34], dur: [9, 16] },
  balloons: { motif: "balloon", n: 7, anim: "rise", size: [52, 96], dur: [13, 22] }, snow: { motif: "dot", n: 26, anim: "fall", size: [5, 12], dur: [9, 18] },
  stars: { motif: "star", n: 18, anim: "twinkle", size: [8, 20], dur: [2.5, 5] }, sparkle: { motif: "spark", n: 22, anim: "twinkle", size: [8, 22], dur: [1.8, 4] },
};
const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export function Effect({ name }: { name: string }) {
  if (name === "glow") return <div className="fx" aria-hidden="true"><span style={{ inset: "-20%", background: "radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--b) 55%, transparent), transparent 60%)", animation: "breathe 7s ease-in-out infinite", mixBlendMode: "soft-light" }} /></div>;
  const f = FX[name];
  if (!f) return null;
  return (
    <div className="fx" aria-hidden="true">
      {Array.from({ length: f.n }, (_, i) => {
        const size = f.size[0] + rnd(i, 1) * (f.size[1] - f.size[0]), dur = f.dur[0] + rnd(i, 2) * (f.dur[1] - f.dur[0]);
        const css = { left: `${rnd(i, 3) * 96}%`, top: f.anim === "twinkle" ? `${rnd(i, 4) * 96}%` : 0, width: size, height: size, animation: `${f.anim} ${dur}s ${f.anim === "twinkle" ? "ease-in-out" : "linear"} ${-rnd(i, 5) * dur}s infinite`, "--dx": `${(rnd(i, 6) - 0.5) * 160}px`, "--spin": `${(rnd(i, 7) - 0.5) * 720}deg` } as React.CSSProperties;
        if (f.motif === "dot") return <span key={i} style={{ ...css, borderRadius: 99, background: "#fff", opacity: 0.85 }} />;
        if (f.motif === "spark") return <svg key={i} viewBox="0 0 20 20" style={css}><path d="M10 0c1 7 3 9 10 10-7 1-9 3-10 10-1-7-3-9-10-10 7-1 9-3 10-10Z" fill="var(--b)" /></svg>;
        if (f.motif === "rosepetal") return <svg key={i} viewBox="0 0 20 20" style={css}><path d="M10 1c7 4 8 13 0 18C2 14 3 5 10 1Z" fill={i % 3 ? "var(--b)" : "var(--a)"} /></svg>;
        return <Motif key={i} name={f.motif as string} style={css} />;
      })}
    </div>
  );
}

/** Nine anchor points: top row, middle edges, bottom row. Kept to the margins so text stays readable. */
const POS: React.CSSProperties[] = [{ left: "2%", top: 8 }, { left: "50%", top: 4, translate: "-50% 0" }, { right: "2%", top: 8 }, { left: "-1.5%", top: "46%" }, { left: "50%", top: "50%", translate: "-50% -50%", opacity: 0.18 }, { right: "-1.5%", top: "46%" }, { left: "2%", bottom: 44 }, { left: "50%", bottom: 40, translate: "-50% 0" }, { right: "2%", bottom: 44 }];
export const POS_LABELS = ["Top left", "Top centre", "Top right", "Left edge", "Behind", "Right edge", "Bottom left", "Bottom centre", "Bottom right"];
export const Stickers = ({ items }: { items: Design["stickers"] }) => <>{items.map((x, i) => <Motif key={i} name={x.motif} className="pointer-events-none absolute z-[2]" style={{ ...POS[x.pos], width: `calc(clamp(44px, 15cqi, 104px) * ${x.size})` }} />)}</>;

/** Short original tunes synthesised in the browser: nothing to download or license. */
const TUNES: Record<string, { notes: number[]; beat: number; wave: OscillatorType; decay: number }> = {
  musicbox: { notes: [72, 76, 79, 84, 79, 76, 74, 77, 81, 77, 74, 71, 72, 0, 67, 0], beat: 0.32, wave: "sine", decay: 1.1 },
  calm: { notes: [57, 0, 64, 0, 69, 0, 67, 64, 55, 0, 62, 0, 67, 0, 64, 0], beat: 0.52, wave: "sine", decay: 2.2 },
  bright: { notes: [67, 71, 74, 71, 76, 74, 71, 67, 69, 72, 76, 72, 79, 76, 74, 71], beat: 0.21, wave: "triangle", decay: 0.5 },
  festive: { notes: [60, 61, 64, 65, 67, 0, 67, 65, 68, 67, 65, 64, 65, 64, 61, 60], beat: 0.27, wave: "triangle", decay: 0.8 },
};
export function MusicButton({ name }: { name: string }) {
  const { t } = useLive();
  const [on, setOn] = useState(false);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  useEffect(() => { stop.current(); setOn(false); }, [name]);
  const tune = TUNES[name];
  if (!tune) return null;
  const toggle = () => {
    if (on) { stop.current(); setOn(false); return; }
    const ctx = new AudioContext();
    let i = 0, at = ctx.currentTime + 0.05;
    const tick = () => {
      while (at < ctx.currentTime + 0.6) {
        const n = tune.notes[i++ % tune.notes.length]!;
        if (n) {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = tune.wave; o.frequency.value = 440 * 2 ** ((n - 69) / 12);
          g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.13, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, at + tune.decay);
          o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + tune.decay + 0.05);
        }
        at += tune.beat;
      }
    };
    tick();
    const timer = setInterval(tick, 200);
    stop.current = () => { clearInterval(timer); void ctx.close().catch(() => {}); stop.current = () => {}; };
    setOn(true);
  };
  return <button type="button" onClick={toggle} aria-pressed={on} className="absolute right-3 top-3 z-10 flex min-h-11 items-center gap-2 rounded-xl bg-[var(--surface)] px-3 font-bold text-[var(--ink)] no-print" data-noexport>{on ? <Square size={16} /> : <Music size={18} />}{on ? t.stop : t.music}</button>;
}

/** Sends a response and reports where it stands. */
export function useSend() {
  const live = useLive();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  const send = async (input: SubmitInput) => {
    setState("busy"); setError("");
    const r = await live.submit(input).catch((): SubmitResult => ({ ok: false, error: "failed" }));
    setState(r.ok ? "done" : "idle");
    if (!r.ok) setError(r.error === "already" ? live.t.already : r.error === "rate" ? "Too many tries. Wait a minute and try again." : live.t.error);
    return r;
  };
  return { send, busy: state === "busy", done: state === "done", error, setError, reset: () => setState("idle") };
}

/** Name and message box used by letters, walls, question boxes and guesses. */
export function MessageForm({ kind, label, askName = true, allowAnonymous = false, promptId, placeholder, note, onDone }: { kind: ResponseKind; label: string; askName?: boolean; allowAnonymous?: boolean; promptId?: string; placeholder?: string; note?: string; onDone?: () => void }) {
  const { t } = useLive();
  const { send, busy, done, error, setError, reset } = useSend();
  const [name, setName] = useState(""), [text, setText] = useState(""), [anon, setAnon] = useState(allowAnonymous), [pending, setPending] = useState(false);
  if (done) return <div role="status" className="pop py-3 text-center"><p className="disp t-md">{t.sent}</p><p className="mt-1">{pending ? t.waiting : note}</p>{kind === "message" && <button type="button" className="mt-3 font-bold underline" onClick={() => { setText(""); reset(); }}>{t.reply}</button>}</div>;
  return (
    <form className="grid gap-3" onSubmit={async (ev) => {
      ev.preventDefault();
      if (!text.trim()) return;
      if (askName && !anon && !name.trim()) return setError(t.nameNeeded);
      const r = await send({ kind, name: anon ? "" : name.trim(), text: text.trim(), promptId, anonymous: anon });
      if (r.ok) { setPending(!!r.pending); onDone?.(); }
    }}>
      <label className="block"><span className="mb-1 block font-bold">{label}</span><textarea className="cfield" rows={3} maxLength={600} required value={text} onChange={(ev) => setText(ev.target.value)} placeholder={placeholder} /></label>
      {askName && !anon && <label className="block"><span className="mb-1 block font-bold">{t.yourName}</span><input className="cfield" maxLength={40} autoComplete="given-name" value={name} onChange={(ev) => setName(ev.target.value)} /></label>}
      {allowAnonymous && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={anon} onChange={(ev) => setAnon(ev.target.checked)} className="size-5" />{t.stayAnonymous}</label>}
      {error && <p role="alert" className="font-bold">{error}</p>}
      <button className="cbtn justify-self-start" disabled={busy}>{t.send}</button>
    </form>
  );
}

export function Bars({ options, tally, chosen }: { options: { id: string; text: string }[]; tally: Record<string, number> | undefined; chosen?: string[] }) {
  const total = options.reduce((n, o) => n + (tally?.[o.id] ?? 0), 0);
  return (
    <ul className="grid gap-2">{options.map((o) => {
      const v = tally?.[o.id] ?? 0, pct = total ? Math.round((v / total) * 100) : 0;
      return <li key={o.id} className="relative overflow-hidden rounded-xl border-2 border-current/20 px-4 py-2.5"><span aria-hidden="true" className="absolute inset-y-0 left-0 transition-[width] duration-500" style={{ width: `${pct}%`, background: `color-mix(in srgb, var(${chosen?.includes(o.id) ? "--a" : "--b"}) 32%, transparent)` }} /><span className="relative flex justify-between gap-3"><span className={chosen?.includes(o.id) ? "font-bold" : ""}>{o.text}</span><span className="font-bold tabular-nums">{pct}%</span></span></li>;
    })}</ul>
  );
}
