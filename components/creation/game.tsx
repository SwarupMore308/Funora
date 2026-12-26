"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Motif } from "@/components/art/art";
import { resolveClues, resolveDeck, resolvePairs, type DeckCard } from "@/content/packs";
import type { EngineProps } from "./view";
import { useLive } from "./context";
import { Bars, rows, s, strs, useSend } from "./parts";

const shuffle = <T,>(xs: T[]): T[] => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
const Wrap = ({ content, children }: { content: EngineProps["content"]; children: React.ReactNode }) => <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-14"><header className="mb-6 text-center"><h1 className="disp t-lg">{s(content.title)}</h1><p className="txt mt-1">{s(content.intro)}</p></header>{children}</div>;

function Deck({ content }: EngineProps) {
  const { t, activity } = useLive();
  const cards = useMemo(() => resolveDeck(strs(content.packs), s(content.level), rows(content.prompts)), [content.packs, content.level, content.prompts]);
  const kinds = useMemo(() => [...new Set(cards.map((c) => c.kind).filter(Boolean))] as string[], [cards]);
  const [card, setCard] = useState<DeckCard | null>(null), [n, setN] = useState(0);
  const piles = useRef<Record<string, DeckCard[]>>({});
  useEffect(() => { piles.current = {}; setCard(null); }, [cards]);
  const limit = Number(s(content.timer)) || 0;
  const draw = (kind?: string) => {
    const k = kind ?? "all";
    // Cards of your own have no kind, so they can turn up under either button.
    if (!piles.current[k]?.length) piles.current[k] = shuffle(kind ? cards.filter((c) => !c.kind || c.kind === kind) : cards);
    setCard(piles.current[k]!.pop() ?? null); setN((x) => x + 1);
  };
  return (
    <Wrap content={content}>
      <div className="relative mx-auto aspect-[4/5] w-full max-w-sm">
        <div className="absolute inset-0 translate-x-2 rotate-3 rounded-3xl bg-[var(--c)]" /><div className="absolute inset-0 -translate-x-2 -rotate-2 rounded-3xl bg-[var(--b)]" />
        <div key={n} aria-live="polite" className="pop absolute inset-0 flex flex-col items-center justify-center rounded-3xl border-[3px] border-[var(--ink)] bg-[var(--surface)] p-7 text-center text-[var(--ink)]">
          {card ? <>{card.kind && <p className="mb-3 rounded-full bg-[var(--a)] px-4 py-1 font-bold text-[var(--on-a)]">{card.kind}</p>}<p className="disp t-md">{card.text}</p>{limit > 0 && <Ring key={n} seconds={limit} />}</> : <><Motif name={activity.motifs[0]!} className="w-2/5" /><p className="mt-4 font-bold">{cards.length} cards</p></>}
        </div>
      </div>
      <div className="mt-9 flex flex-wrap justify-center gap-3">{kinds.length > 1 ? kinds.map((k) => <button key={k} type="button" className="cbtn" onClick={() => draw(k)}>{k}</button>) : <button type="button" className="cbtn" disabled={!cards.length} onClick={() => draw()}>{card ? t.draw : t.start}</button>}</div>
    </Wrap>
  );
}
function Ring({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => { if (left <= 0) return; const id = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(id); }, [left]);
  return <div className="relative mt-5 size-16" role="timer" aria-label={`${left} seconds left`}><svg viewBox="0 0 40 40" className="-rotate-90"><circle cx="20" cy="20" r="17" fill="none" stroke="color-mix(in srgb, var(--ink) 15%, transparent)" strokeWidth="5" /><circle cx="20" cy="20" r="17" fill="none" stroke="var(--a)" strokeWidth="5" strokeDasharray={`${(left / seconds) * 107} 107`} style={{ transition: "stroke-dasharray 1s linear" }} /></svg><span className="absolute inset-0 grid place-items-center font-bold tabular-nums">{left}</span></div>;
}

function Choice({ content }: EngineProps) {
  const { t, data, mode } = useLive();
  const pairs = useMemo(() => resolvePairs(strs(content.packs), rows(content.pairs)), [content.packs, content.pairs]);
  const [i, setI] = useState(0), [picks, setPicks] = useState<Record<string, string[]>>({});
  const { send, busy, done, error, reset } = useSend();
  const p = pairs[i];
  if (!p) return (
    <Wrap content={content}>
      {!done && mode === "live" ? <div className="sheet text-center"><p className="disp t-md mb-4">{pairs.length ? t.done : ""}</p><button type="button" className="cbtn" disabled={busy || !pairs.length} onClick={() => void send({ kind: "vote", choices: picks })}>{t.vote}</button>{error && <p role="alert" className="mt-3 font-bold">{error}</p>}</div>
        : <div className="grid gap-4">{pairs.map((x) => mode === "live" ? <div key={x.id} className="sheet !p-4"><Bars options={[{ id: "a", text: x.a }, { id: "b", text: x.b }]} tally={data.tally[x.id]} chosen={picks[x.id]} /></div> : <div key={x.id} className="sheet !p-4"><strong>{picks[x.id]?.[0] === "a" ? x.a : x.b}</strong> <span className="opacity-80">/ {picks[x.id]?.[0] === "a" ? x.b : x.a}</span></div>)}</div>}
      <button type="button" className="cbtn alt mx-auto mt-5" onClick={() => { setPicks({}); setI(0); reset(); }}>{t.again}</button>
    </Wrap>
  );
  const pick = (o: string) => { setPicks({ ...picks, [p.id]: [o] }); setI(i + 1); };
  return (
    <Wrap content={content}>
      <p className="mb-3 text-center font-bold tabular-nums">{i + 1}/{pairs.length}</p>
      <div key={p.id} className="pop grid gap-3 @2xl:grid-cols-2">{(["a", "b"] as const).map((o) => <button key={o} type="button" onClick={() => pick(o)} className="disp t-md grid min-h-44 place-items-center rounded-3xl p-6 text-center transition-transform active:scale-95" style={{ background: o === "a" ? "var(--a)" : "var(--c)", color: `var(--on-${o === "a" ? "a" : "c"})` }}>{p[o]}</button>)}</div>
    </Wrap>
  );
}

function Guess({ content }: EngineProps) {
  const { t } = useLive();
  const all = useMemo(() => resolveClues(strs(content.packs), rows(content.clues)), [content.packs, content.clues]);
  const [i, setI] = useState(0), [score, setScore] = useState(0), [hint, setHint] = useState(false), [shown, setShown] = useState(false);
  const c = all[i];
  const next = (ok: boolean) => { setScore(score + (ok ? 1 : 0)); setHint(false); setShown(false); setI(i + 1); };
  if (!c) return <Wrap content={content}><div className="sheet text-center" role="status"><p className="font-bold">{t.score}</p><p className="disp t-xl">{score} {t.outOf} {all.length}</p><button type="button" className="cbtn mt-5" onClick={() => { setI(0); setScore(0); }}>{t.again}</button></div></Wrap>;
  const emoji = !/[a-zA-Z\u0900-\u097F]/.test(c.clue);
  return (
    <Wrap content={content}>
      <p className="mb-3 text-center font-bold tabular-nums">{i + 1}/{all.length}</p>
      <div key={c.id} className="sheet pop text-center" aria-live="polite"><p className={emoji ? "" : "disp t-md"} style={emoji ? { fontSize: "clamp(3rem, 17cqi, 6rem)", lineHeight: 1.2 } : undefined}>{c.clue}</p>{hint && c.hint && <p className="mt-4">{t.hint}: {c.hint}</p>}{shown && <p className="disp t-lg pop mt-5 text-[var(--a)]">{c.answer}</p>}</div>
      <div className="mt-5 flex flex-wrap justify-center gap-3">{shown ? <><button type="button" className="cbtn" onClick={() => next(true)}>{t.gotIt}</button><button type="button" className="cbtn alt" onClick={() => next(false)}>{t.missed}</button></> : <>{c.hint && !hint && <button type="button" className="cbtn alt" onClick={() => setHint(true)}>{t.hint}</button>}<button type="button" className="cbtn" onClick={() => setShown(true)}>{t.reveal}</button></>}</div>
    </Wrap>
  );
}

function Bingo({ content }: EngineProps) {
  const { t } = useLive();
  const cells = useMemo(() => { const c = rows(content.cells).slice(0, 24).map((x) => x.text!); while (c.length < 24) c.push(""); return [...c.slice(0, 12), s(content.free) || "Free", ...c.slice(12)]; }, [content.cells, content.free]);
  const [on, setOn] = useState<Set<number>>(new Set([12]));
  const lines = [...Array(5).keys()].flatMap((r) => [[0, 1, 2, 3, 4].map((c) => r * 5 + c), [0, 1, 2, 3, 4].map((c) => c * 5 + r)]).concat([[0, 6, 12, 18, 24], [4, 8, 12, 16, 20]]);
  const win = lines.some((l) => l.every((x) => on.has(x)));
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-3 py-14">
      <div data-export className="p-3"><header className="mb-4 text-center"><h1 className="disp t-xl">{s(content.title)}</h1><p>{s(content.intro)}</p></header>
        <div className="grid grid-cols-5 gap-1 rounded-2xl bg-[var(--ink)] p-1.5">{cells.map((c, i) => <button key={i} type="button" aria-pressed={on.has(i)} onClick={() => { if (i === 12) return; const n = new Set(on); if (!n.delete(i)) n.add(i); setOn(n); }} className="grid aspect-square place-items-center overflow-hidden rounded-lg p-1 text-center font-medium leading-[1.12]" style={{ fontSize: "clamp(.62rem, 2.5cqi, .98rem)", hyphens: "auto", background: on.has(i) ? "var(--a)" : "var(--surface)", color: on.has(i) ? "var(--on-a)" : "var(--ink)" }}>{c}</button>)}</div></div>
      <p role="status" className="disp t-lg mt-4 min-h-12 text-center">{win ? t.bingo : ""}</p>
    </div>
  );
}

function Wheel({ content }: EngineProps) {
  const { t } = useLive();
  const slices = rows(content.slices).map((x) => x.text!).filter((x) => x.trim());
  const [turn, setTurn] = useState(0), [hit, setHit] = useState<number | null>(null), [busy, setBusy] = useState(false);
  const step = 360 / Math.max(1, slices.length), fills = ["var(--a)", "var(--b)", "var(--c)"], text = ["var(--on-a)", "var(--on-b)", "var(--on-c)"];
  const xy = (deg: number, r: number) => [100 + r * Math.sin((deg * Math.PI) / 180), 100 - r * Math.cos((deg * Math.PI) / 180)];
  const spin = () => {
    const n = crypto.getRandomValues(new Uint32Array(1))[0]! % slices.length;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setBusy(true); setHit(null);
    setTurn((cur) => Math.ceil(cur / 360) * 360 + (reduced ? 0 : 1800) + 360 - (n * step + step / 2));
    setTimeout(() => { setHit(n); setBusy(false); }, reduced ? 50 : 4100);
  };
  if (slices.length < 2) return null;
  return (
    <Wrap content={content}>
      <div className="relative mx-auto w-full max-w-md"><svg viewBox="0 0 30 26" className="absolute left-1/2 top-[-6px] z-10 w-9 -translate-x-1/2" aria-hidden="true"><path d="M2 2h26L15 25Z" fill="var(--page-ink)" /></svg>
        <svg viewBox="0 0 200 200" style={{ transform: `rotate(${turn}deg)`, transition: "transform 4s cubic-bezier(.12,.7,.1,1)" }} role="img" aria-label={`Wheel with ${slices.length} slices`}>
          <circle cx="100" cy="100" r="98" fill="var(--ink)" />
          {slices.map((x, i) => { const [x1, y1] = xy(i * step, 94), [x2, y2] = xy((i + 1) * step, 94); const k = i === slices.length - 1 && slices.length % 3 === 1 ? 1 : i % 3; return <g key={i}><path d={`M100 100 L${x1} ${y1} A94 94 0 ${step > 180 ? 1 : 0} 1 ${x2} ${y2}Z`} fill={fills[k]} /><text x="100" y="100" transform={`rotate(${i * step + step / 2} 100 100) translate(0 -88) rotate(90 100 100)`} fill={text[k]} fontSize={Math.min(9, 90 / Math.max(12, x.length) + 3)} fontWeight="700" dominantBaseline="middle">{x.length > 24 ? `${x.slice(0, 22)}…` : x}</text></g>; })}
          <circle cx="100" cy="100" r="13" fill="var(--surface)" />
        </svg></div>
      <p role="status" className="disp t-lg mt-5 min-h-14 text-center">{hit !== null ? slices[hit] : ""}</p>
      <button type="button" className="cbtn mx-auto mt-2" disabled={busy} onClick={spin}>{busy ? t.spinning : t.spin}</button>
    </Wrap>
  );
}

const MODES = { deck: Deck, choice: Choice, guess: Guess, bingo: Bingo, wheel: Wheel } as Record<string, (p: EngineProps) => React.ReactNode>;
export default function GameEngine(p: EngineProps) { const M = MODES[useLive().activity.mode] ?? Deck; return <M {...p} />; }
