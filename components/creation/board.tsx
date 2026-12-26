"use client";
import { useState } from "react";
import { Motif } from "@/components/art/art";
import type { EngineProps } from "./view";
import { useLive, type WallEntry } from "./context";
import { Bars, MessageForm, Photo, qs, rows, s, useSend } from "./parts";

const Wrap = ({ content, children }: { content: EngineProps["content"]; children: React.ReactNode }) => {
  const { activity } = useLive();
  return <div className="mx-auto w-full max-w-2xl px-4 py-14"><header className="mb-7 text-center">{s(content.photo) ? <Photo src={s(content.photo)} className="mx-auto mb-5 aspect-[4/3] w-full max-w-sm rounded-2xl border-8 border-[var(--surface)]" /> : <Motif name={activity.motifs[0]!} className="mx-auto w-28" />}<h1 className="disp t-xl mt-2">{s(content.title) || s(content.headline)}</h1><p className="txt t-md mt-2">{s(content.intro)}</p></header>{children}</div>;
};
const SAMPLE: WallEntry[] = [{ id: "s1", name: "Isha", text: "You remembered my birthday when I had forgotten it myself. That says everything.", at: "" }, { id: "s2", name: "Kabir", text: "For the record, the bus was your fault. Best day though.", at: "" }];
function Wall({ sample }: { sample?: WallEntry[] }) {
  const { t, data, mode } = useLive();
  const list = data.wall.length ? data.wall : mode === "live" ? [] : (sample ?? SAMPLE);
  return <section className="mt-9"><h2 className="disp t-md mb-4 text-center">{t.wall}</h2>{list.length === 0 ? <p className="text-center">{t.empty}</p> : <ul className="gap-4 @2xl:columns-2">{list.map((m, i) => <li key={m.id} className="mb-4 break-inside-avoid rounded-2xl bg-[var(--surface)] p-5 text-[var(--ink)]" style={{ borderTop: `8px solid var(${["--a", "--b", "--c"][i % 3]})` }}>{m.prompt && <p className="mb-1 text-[.92em]">{m.prompt}</p>}<p className="txt font-medium">{m.text}</p>{m.reply && <p className="txt mt-3 border-l-4 border-[var(--a)] pl-3"><span className="font-bold">{t.repliedBy}: </span>{m.reply}</p>}<p className="mt-2 text-[.92em]">{m.name || t.anonymous}</p></li>)}</ul>}</section>;
}

function Inbox({ content }: EngineProps) {
  const { t } = useLive();
  const prompts = rows(content.prompts);
  const [id, setId] = useState(prompts[0]?.id ?? "");
  const cur = prompts.find((p) => p.id === id) ?? prompts[0];
  return <Wrap content={content}><div className="sheet">{prompts.length > 1 && <div role="radiogroup" className="mb-5 grid gap-2">{prompts.map((p) => <button key={p.id} type="button" role="radio" aria-checked={p.id === cur?.id} className="opt" onClick={() => setId(p.id)}>{p.text}</button>)}</div>}<MessageForm key={cur?.id} kind="message" label={cur?.text ?? t.yourMessage} allowAnonymous={content.anonymous === true} promptId={cur?.id} note={t.sentPrivate} /></div>{content.showWall === true && <Wall sample={[{ id: "s", name: "", prompt: cur?.text, text: "What would you do with a free year?", reply: "Learn to swim, then live somewhere with a sea.", at: "" }]} />}</Wrap>;
}

function Poll({ content }: EngineProps) {
  const { t, data, mode } = useLive();
  const questions = qs(content.questions), multi = content.multi === true;
  const [pick, setPick] = useState<Record<string, string[]>>({}), [name, setName] = useState("");
  const { send, busy, done, error, setError, reset } = useSend();
  const toggle = (q: string, o: string) => setPick((p) => { const cur = p[q] ?? []; return { ...p, [q]: multi ? (cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o]) : [o] }; });
  return <Wrap content={content}><div className="grid gap-5">{questions.map((q) => <section key={q.id} className="sheet"><Photo src={q.image} className="mb-4 aspect-[16/10] w-full rounded-xl" /><h2 className="disp t-md mb-3">{q.prompt}</h2>{done && (content.showResults === true || mode !== "live") ? <Bars options={q.options} tally={data.tally[q.id]} chosen={pick[q.id]} /> : <div role={multi ? "group" : "radiogroup"} aria-label={q.prompt} className="grid gap-2.5">{q.options.map((o) => <button key={o.id} type="button" role={multi ? "checkbox" : "radio"} aria-checked={pick[q.id]?.includes(o.id) ?? false} disabled={done} className="opt" onClick={() => toggle(q.id, o.id)}><Photo src={o.image} className="size-14 rounded-lg" />{o.text}</button>)}</div>}</section>)}</div>
    {done ? <div className="mt-5 text-center" role="status"><p className="disp t-md">{t.voted}</p><button type="button" className="mt-2 font-bold underline" onClick={reset}>{t.back}</button></div> : <div className="mt-5 grid gap-3"><label><span className="mb-1 block font-bold">{t.yourName}</span><input className="cfield" maxLength={40} value={name} onChange={(ev) => setName(ev.target.value)} /></label>{error && <p role="alert" className="font-bold">{error}</p>}<button type="button" className="cbtn" disabled={busy} onClick={() => { if (questions.some((q) => !pick[q.id]?.length)) return setError(t.answerAll); setError(""); void send({ kind: "vote", name: name.trim(), choices: pick }); }}>{t.vote}</button></div>}</Wrap>;
}

const WallPage = ({ content }: EngineProps) => { const { t } = useLive(); return <Wrap content={content}><div className="sheet"><MessageForm kind="message" label={t.yourMessage} /></div><Wall /></Wrap>; };

function Bucket({ content }: EngineProps) {
  const { t, data } = useLive();
  const items = rows(content.items);
  const [on, setOn] = useState<string[]>([]), [name, setName] = useState("");
  const { send, busy, done, error, setError, reset } = useSend();
  return <Wrap content={content}><ul className="grid gap-2.5">{items.map((x) => { const n = data.tally.items?.[x.id] ?? 0, yes = on.includes(x.id); return <li key={x.id} className="rounded-2xl bg-[var(--surface)]"><button type="button" role="checkbox" aria-checked={yes} className="opt" onClick={() => { setOn(yes ? on.filter((i) => i !== x.id) : [...on, x.id]); if (done) reset(); }}><span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg border-2 border-[var(--a)]">{yes && <span className="size-4 rounded bg-[var(--a)]" />}</span><span className="flex-1">{x.text}</span><span className="font-bold tabular-nums">{n}</span></button></li>; })}</ul>
    <div className="mt-5 grid gap-3">{done ? <p role="status" className="disp t-md text-center">{t.voted}</p> : <><label><span className="mb-1 block font-bold">{t.yourName}</span><input className="cfield" maxLength={40} value={name} onChange={(ev) => setName(ev.target.value)} /></label>{error && <p role="alert" className="font-bold">{error}</p>}<button type="button" className="cbtn" disabled={busy || !on.length} onClick={() => { if (!name.trim()) return setError(t.nameNeeded); void send({ kind: "vote", name: name.trim(), choices: { items: on } }); }}>{t.imIn}</button></>}</div>
    {content.suggest === true && <div className="sheet mt-8"><MessageForm kind="message" label={t.suggest} note={t.sentPrivate} /></div>}</Wrap>;
}

function Admirer({ content }: EngineProps) {
  const { t } = useLive();
  const clues = rows(content.clues);
  const [n, setN] = useState(0);
  return <Wrap content={content}><div className="sheet text-center">{s(content.to) && <p className="font-bold">{t.dear} {s(content.to)}</p>}<p className="txt t-md mt-2">{s(content.message)}</p></div>
    {clues.length > 0 && <ul className="mt-6 grid gap-3 @2xl:grid-cols-3">{clues.map((c, i) => <li key={c.id}><button type="button" disabled={i > n} onClick={() => setN(Math.max(n, i + 1))} className="grid min-h-32 w-full place-items-center rounded-2xl p-4 text-center font-bold disabled:opacity-60" style={{ background: i < n ? "var(--surface)" : "var(--a)", color: i < n ? "var(--ink)" : "var(--on-a)" }}>{i < n ? c.text : `${t.hint} ${i + 1}`}</button></li>)}</ul>}
    {content.allowGuess === true && <div className="sheet mt-6"><MessageForm kind="reply" label={t.guess} askName={false} note={t.sentPrivate} /></div>}</Wrap>;
}

function Challenge({ content }: EngineProps) {
  const { t, data, mode } = useLive();
  const tasks = rows(content.tasks);
  const [on, setOn] = useState<string[]>([]), [name, setName] = useState(""), [note, setNote] = useState("");
  const { send, busy, done, error, setError, reset } = useSend();
  const wall = data.wall.length || mode === "live" ? data.wall : SAMPLE.slice(1);
  return <Wrap content={content}><div className="sheet"><ul className="grid gap-2">{tasks.map((x) => { const yes = on.includes(x.id); return <li key={x.id}><button type="button" role="checkbox" aria-checked={yes} className="opt" onClick={() => { setOn(yes ? on.filter((i) => i !== x.id) : [...on, x.id]); if (done) reset(); }}><span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg border-2 border-[var(--a)]">{yes && <span className="size-4 rounded bg-[var(--a)]" />}</span><span className={yes ? "line-through" : ""}>{x.text}</span></button></li>; })}</ul>
    <p className="disp t-md mt-4 text-center tabular-nums">{on.length}/{tasks.length}</p>
    {done ? <p role="status" className="mt-2 text-center font-bold">{t.sent}</p> : <div className="mt-4 grid gap-3"><label><span className="mb-1 block font-bold">{t.yourName}</span><input className="cfield" maxLength={40} value={name} onChange={(ev) => setName(ev.target.value)} /></label><label><span className="mb-1 block font-bold">{t.yourMessage}</span><input className="cfield" maxLength={200} value={note} onChange={(ev) => setNote(ev.target.value)} /></label>{error && <p role="alert" className="font-bold">{error}</p>}<button type="button" className="cbtn" disabled={busy || !on.length} onClick={() => { if (!name.trim()) return setError(t.nameNeeded); void send({ kind: "challenge", name: name.trim(), text: note.trim(), choices: { tasks: on } }); }}>{t.progress}</button></div>}</div>
    {wall.length > 0 && <ul className="mt-6 grid gap-3">{wall.map((m) => <li key={m.id} className="rounded-2xl bg-[var(--surface)] p-4 text-[var(--ink)]"><p className="font-bold">{m.name} {m.prompt && <span className="font-normal">({m.prompt})</span>}</p><p className="txt">{m.text}</p></li>)}</ul>}</Wrap>;
}

const MODES = { inbox: Inbox, poll: Poll, wall: WallPage, bucket: Bucket, admirer: Admirer, challenge: Challenge } as Record<string, (p: EngineProps) => React.ReactNode>;
export default function BoardEngine(p: EngineProps) { const M = MODES[useLive().activity.mode] ?? WallPage; return <M {...p} />; }
