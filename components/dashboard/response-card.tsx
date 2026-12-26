"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Content, ListItem, Question } from "@/types";
import { getActivity } from "@/content/registry";
import { resolvePairs } from "@/content/packs";
import { personalityResult } from "@/lib/content";
import { answerResponse, deleteResponse, setResponseStatus } from "@/lib/actions/creations";
import { ConfirmButton, useToast } from "@/components/ui/ui";

export interface ResponseRow { id: string; kind: string; display_name: string; payload: { text?: string; promptId?: string; answers?: Record<string, string>; choices?: Record<string, string[]>; attending?: string; guests?: number; flag?: string }; score: number | null; max_score: number | null; status: "visible" | "pending" | "hidden"; owner_reply: string | null; created_at: string; creations: { id: string; title: string; activity_key: string; content: Content } }
const items = (c: Content, k: string) => (Array.isArray(c[k]) ? (c[k] as ListItem[]) : []);

function Body({ r }: { r: ResponseRow }) {
  const c = r.creations.content, a = getActivity(r.creations.activity_key), p = r.payload, questions = (Array.isArray(c.questions) ? c.questions : []) as Question[];
  if (r.kind === "rsvp") return <p className="text-lg">{p.attending === "yes" ? `Coming, ${p.guests} ${p.guests === 1 ? "person" : "people"}` : p.attending === "maybe" ? `Maybe, ${p.guests} ${p.guests === 1 ? "person" : "people"}` : "Cannot come"}</p>;
  if (r.kind === "quiz") {
    const result = a?.mode === "personality" ? personalityResult(questions, items(c, "results"), p.answers ?? {})?.title : null;
    return <><p className="text-lg font-bold">{result ? `Result: ${result}` : a?.mode === "match" ? `${Math.round(((r.score ?? 0) / Math.max(1, r.max_score ?? 1)) * 100)}% match` : `${r.score} out of ${r.max_score}`}</p><details className="mt-1"><summary className="link">See their answers</summary><ul className="mt-2 grid gap-2">{questions.map((q) => <li key={q.id}><span className="text-muted">{q.prompt}</span><br />{q.type === "text" ? p.answers?.[q.id] || "No answer" : q.options.find((o) => o.id === p.answers?.[q.id])?.text ?? "No answer"}</li>)}</ul></details></>;
  }
  if (r.kind === "vote" || r.kind === "challenge") {
    const label = (q: string, o: string) => a?.mode === "bucket" ? items(c, "items").find((x) => x.id === o)?.text : a?.mode === "challenge" ? items(c, "tasks").find((x) => x.id === o)?.text : a?.mode === "vote" ? items(c, "people").find((x) => x.id === o)?.name : a?.mode === "choice" ? resolvePairs((c.packs as string[]) ?? [], items(c, "pairs")).find((x) => x.id === q)?.[o as "a" | "b"] : questions.find((x) => x.id === q)?.options.find((x) => x.id === o)?.text;
    const ask = (q: string) => questions.find((x) => x.id === q)?.prompt ?? items(c, "prompts").find((x) => x.id === q)?.text;
    return <><ul className="grid gap-1">{Object.entries(p.choices ?? {}).slice(0, 30).map(([q, os]) => <li key={q}>{ask(q) && <span className="text-muted">{ask(q)}: </span>}{os.map((o) => label(q, o) ?? "Removed option").join(", ")}</li>)}</ul>{p.text && <p className="mt-2 whitespace-pre-wrap">{p.text}</p>}</>;
  }
  const prompt = items(c, "prompts").find((x) => x.id === p.promptId)?.text;
  return <>{prompt && <p className="text-muted">{prompt}</p>}<p className="whitespace-pre-wrap break-words text-lg">{p.text}</p></>;
}

export function ResponseCard({ r, showTitle }: { r: ResponseRow; showTitle: boolean }) {
  const router = useRouter(), toast = useToast(), a = getActivity(r.creations.activity_key);
  const [reply, setReply] = useState(r.owner_reply ?? ""), [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<{ ok: boolean; error?: string }>, done: string) => { setBusy(true); const x = await f(); setBusy(false); toast(x.ok ? done : (x.error ?? "That did not work."), !x.ok); router.refresh(); };
  // Only these can appear on the page itself, so only these need show and hide.
  const onPage = (r.kind === "message" && a?.mode !== "open" && a?.mode !== "bucket") || r.kind === "challenge";
  return (
    <li className="panel p-4 sm:p-5"><div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1"><span className="font-display text-xl font-bold">{r.display_name || "Anonymous"}</span><time className="text-muted" dateTime={r.created_at}>{new Date(r.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}</time>{r.status === "pending" && <span className="pill bg-gold-soft">Waiting for you</span>}{r.status === "hidden" && <span className="pill bg-mist">Hidden</span>}{r.payload.flag && <span className="pill bg-pink-soft">{r.payload.flag === "link" ? "Contains a link" : "May be abusive"}</span>}</div>
      <Body r={r} />{r.owner_reply && !open && <p className="mt-3 border-l-4 border-gold pl-3"><strong>You replied:</strong> {r.owner_reply}</p>}
      {open && <form className="mt-3 grid gap-2" onSubmit={(e) => { e.preventDefault(); void run(() => answerResponse(r.id, reply), "Your reply is on the page.").then(() => setOpen(false)); }}><textarea className="field" rows={3} maxLength={1000} aria-label="Your reply" value={reply} onChange={(e) => setReply(e.target.value)} /><p className="hint">Replying also shows the message on your page.</p><div className="flex gap-2"><button className="btn btn-primary btn-sm" disabled={busy}>Save reply</button><button type="button" className="btn btn-quiet btn-sm" onClick={() => setOpen(false)}>Cancel</button></div></form>}
      <div className="mt-4 flex flex-wrap items-center gap-2">{onPage && r.status !== "visible" && <button type="button" className="btn btn-gold btn-sm" disabled={busy} onClick={() => run(() => setResponseStatus(r.id, "visible"), "Showing on your page.")}>Approve</button>}{onPage && r.status === "visible" && <button type="button" className="btn btn-quiet btn-sm" disabled={busy} onClick={() => run(() => setResponseStatus(r.id, "hidden"), "Hidden from your page.")}>Hide</button>}{r.kind === "message" && a?.mode === "inbox" && !open && <button type="button" className="btn btn-quiet btn-sm" onClick={() => setOpen(true)}>{r.owner_reply ? "Edit reply" : "Reply"}</button>}<ConfirmButton label="Delete" title="Delete this response?" body="It will be removed from your dashboard and your page. This cannot be undone." confirm="Delete it" onConfirm={() => run(() => deleteResponse(r.id), "Deleted.")} />{showTitle && <Link className="ml-auto underline" href={`/dashboard/responses?creation=${r.creations.id}`}>{r.creations.title}</Link>}</div></li>
  );
}
