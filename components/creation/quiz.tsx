"use client";
import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { Motif } from "@/components/art/art";
import { personalityResult } from "@/lib/content";
import type { Question } from "@/types";
import type { EngineProps } from "./view";
import { useLive, type SubmitResult } from "./context";
import { Bars, Photo, qs, rows, s, useSend } from "./parts";

export default function QuizEngine({ content }: EngineProps) {
  const { t, activity, data, mode: where } = useLive();
  const mode = activity.mode;
  const people = rows(content.people);
  // Votes and open questions run through the same one-at-a-time flow as scored quizzes.
  const questions = useMemo<Question[]>(() => mode === "vote" ? rows(content.prompts).map((p) => ({ id: p.id, type: "choice", prompt: p.text!, options: people.map((x) => ({ id: x.id, text: x.name! })) }))
    : mode === "open" ? rows(content.prompts).map((p) => ({ id: p.id, type: "text", prompt: p.text!, options: [] })) : qs(content.questions), [content, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState(-1), [name, setName] = useState(""), [given, setGiven] = useState<Record<string, string>>({}), [result, setResult] = useState<SubmitResult | null>(null);
  const { send, busy, error, setError, reset } = useSend();
  const q = questions[step], last = step === questions.length - 1;
  const needName = mode !== "personality";

  const finish = async (answers: Record<string, string>) => {
    const r = await send(mode === "vote" ? { kind: "vote", name, choices: Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, [v]])) }
      : mode === "open" ? { kind: "message", name, text: questions.map((x) => `${x.prompt}\n${answers[x.id] ?? ""}`).join("\n\n").slice(0, 6000), answers } : { kind: "quiz", name, answers });
    if (r.ok) setResult(r);
  };
  const advance = () => { if (!given[q!.id]?.trim()) return setError(t.answerAll); setError(""); if (last) void finish(given); else setStep(step + 1); };
  const restart = () => { setResult(null); setGiven({}); setStep(-1); reset(); };

  if (result) return <Wrap><Result {...{ content, questions, given, result, people }} />{(content.retry === true || where !== "live" || mode === "personality") && <button type="button" className="cbtn alt mt-6" onClick={restart}>{t.again}</button>}</Wrap>;

  if (step < 0) return (
    <Wrap>
      <div className="text-center"><Motif name={activity.motifs[0]!} className="mx-auto w-32" /><h1 className="disp t-xl mt-4">{s(content.title)}</h1><p className="txt t-md mt-3">{s(content.intro)}</p></div>
      <form className={`mx-auto mt-7 grid max-w-md gap-4 ${needName ? "sheet" : ""}`} onSubmit={(ev) => { ev.preventDefault(); if (needName && !name.trim()) return setError(t.nameNeeded); setError(""); setStep(0); }}>
        {needName && <label><span className="mb-1 block font-bold">{t.yourName}</span><input className="cfield" maxLength={40} autoComplete="given-name" value={name} onChange={(ev) => setName(ev.target.value)} /></label>}
        {error && <p role="alert" className="font-bold">{error}</p>}
        <button className="cbtn" disabled={!questions.length}>{t.start}</button>
      </form>
      {content.leaderboard === true && data.leaderboard.length > 0 && <Leaderboard />}
    </Wrap>
  );

  return (
    <Wrap>
      <div className="mb-5 flex items-center gap-3"><progress className="sr-only" max={questions.length} value={step + 1} /><div className="flex flex-1 gap-1.5" aria-hidden="true">{questions.map((x, i) => <span key={x.id} className="h-2 flex-1 rounded-full" style={{ background: i <= step ? "var(--a)" : "color-mix(in srgb, var(--page-ink) 22%, transparent)" }} />)}</div><span className="font-bold tabular-nums">{step + 1}/{questions.length}</span></div>
      <div key={q!.id} className="sheet pop">
        <Photo src={q!.image} className="mb-4 aspect-[16/10] w-full rounded-xl" />
        <h2 className="disp t-md mb-4" id={`p-${q!.id}`}>{mode === "vote" ? `…${q!.prompt}` : q!.prompt}</h2>
        {q!.type === "text" ? <textarea aria-labelledby={`p-${q!.id}`} className="cfield" rows={mode === "open" ? 4 : 1} maxLength={mode === "open" ? 800 : 80} placeholder={t.typeAnswer} value={given[q!.id] ?? ""} onChange={(ev) => setGiven({ ...given, [q!.id]: ev.target.value })} />
          : <div role="radiogroup" aria-labelledby={`p-${q!.id}`} className={q!.options.some((o) => o.image) ? "grid grid-cols-2 gap-3" : "grid gap-2.5"}>{q!.options.map((o) => (
            <button key={o.id} type="button" role="radio" aria-checked={given[q!.id] === o.id} className={`opt ${o.image ? "flex-col !items-stretch !p-2" : ""}`} onClick={() => { setGiven({ ...given, [q!.id]: o.id }); setError(""); }}>{o.image && <Photo src={o.image} alt={o.text} className="aspect-square w-full rounded-lg" />}<span>{o.text}</span></button>))}</div>}
      </div>
      {error && <p role="alert" className="mt-3 font-bold">{error}</p>}
      <div className="mt-5 flex justify-between gap-3"><button type="button" className="cbtn alt" onClick={() => setStep(step - 1)}>{t.back}</button><button type="button" className="cbtn" disabled={busy} onClick={advance}>{last ? (mode === "vote" ? t.vote : mode === "open" ? t.send : t.finish) : t.next}</button></div>
    </Wrap>
  );
}
const Wrap = ({ children }: { children: React.ReactNode }) => <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-14">{children}</div>;

function Leaderboard() {
  const { t, data } = useLive();
  return <section className="sheet mx-auto mt-6 w-full max-w-md"><h2 className="disp t-md mb-3">{t.leaderboard}</h2><ol className="grid gap-1.5">{data.leaderboard.slice(0, 10).map((x, i) => <li key={i} className="flex items-center gap-3"><span className="w-6 text-right font-bold tabular-nums">{i + 1}</span><span className="flex-1 truncate">{x.name || t.anonymous}</span><span className="font-bold tabular-nums">{x.score}/{x.max}</span></li>)}</ol></section>;
}
function Result({ content, questions, given, result, people }: { content: EngineProps["content"]; questions: Question[]; given: Record<string, string>; result: SubmitResult; people: ReturnType<typeof rows> }) {
  const { t, activity, data } = useLive();
  if (activity.mode === "open") return <div className="sheet text-center" role="status"><p className="disp t-lg">{t.sent}</p><p className="mt-2">{t.sentPrivate}</p></div>;
  if (activity.mode === "vote") return <div><h1 className="disp t-lg mb-4 text-center">{t.voted}</h1><div className="grid gap-4">{questions.map((q) => <section key={q.id} className="sheet"><h2 className="disp t-md mb-3">…{q.prompt}</h2><Bars options={people.map((p) => ({ id: p.id, text: p.name! }))} tally={data.tally[q.id]} chosen={given[q.id] ? [given[q.id]!] : []} /></section>)}</div></div>;
  if (activity.mode === "personality") { const r = personalityResult(questions, rows(content.results), given); return <div className="sheet pop text-center" role="status"><Motif name={activity.motifs[1]!} className="mx-auto w-28" /><h1 className="disp t-xl mt-3">{r?.title}</h1><p className="txt t-md mt-3">{r?.text}</p></div>; }
  const pct = result.max ? Math.round((result.score! / result.max) * 100) : 0;
  return (
    <div>
      <div className="sheet pop text-center" role="status"><p className="font-bold">{activity.mode === "match" ? "" : t.score}</p><p className="disp t-xl tabular-nums">{activity.mode === "match" ? `${pct}% ${t.match}` : `${result.score} ${t.outOf} ${result.max}`}</p><p className="t-md mt-2">{pct >= 60 ? s(content.high) : s(content.low)}</p></div>
      {result.answers && <ul className="sheet mt-5 grid gap-4">{questions.map((q) => { const ok = result.correct?.[q.id]; const name = (id?: string) => (q.type === "text" ? id?.split("|")[0] : q.options.find((o) => o.id === id)?.text); return <li key={q.id} className="flex gap-3">{ok ? <Check className="mt-1 shrink-0" aria-label="Correct" /> : <X className="mt-1 shrink-0" aria-label="Not correct" />}<div><p className="font-bold">{q.prompt}</p><p>{t.yourAnswer}: {name(given[q.id])}</p>{!ok && <p>{t.rightAnswer}: <strong>{name(result.answers![q.id])}</strong></p>}</div></li>; })}</ul>}
      {content.leaderboard === true && data.leaderboard.length > 0 && <Leaderboard />}
    </div>
  );
}
