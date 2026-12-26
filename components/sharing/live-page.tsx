"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Activity, Content, Design, Lang } from "@/types";
import type { Look } from "@/lib/look";
import { CreationView } from "@/components/creation/view";
import type { PublicData, SubmitInput } from "@/components/creation/context";
import { reportPublication, submitResponse } from "@/lib/actions/respond";
import { track } from "@/lib/client";
import { Logo } from "@/components/art/art";
import { Modal } from "@/components/ui/ui";

const REASONS = [["harassment", "It bullies or threatens someone"], ["hate", "It attacks a group of people"], ["sexual", "It is sexual or shows nudity"], ["privacy", "It shares private details or photos"], ["spam", "It is spam or a scam"], ["other", "Something else"]] as const;
export function LivePage({ slug, title, activity, content, design, look, lang, today, data }: { slug: string; title: string; activity: Pick<Activity, "key" | "name" | "engine" | "mode" | "motifs">; content: Content; design: Design; look: Look; lang: Lang; today: string; data: PublicData }) {
  const [open, setOpen] = useState(false), [reason, setReason] = useState<string>("harassment"), [details, setDetails] = useState(""), [state, setState] = useState<"idle" | "busy" | "sent" | "failed">("idle");
  useEffect(() => track("link_visit", { slug }), [slug]);
  const submit = useCallback((i: SubmitInput) => { if (i.kind === "quiz") track("quiz_play", { slug }); return submitResponse(slug, i); }, [slug]);
  return (
    <main className="flex min-h-dvh flex-col"><h1 className="sr-only">{title}</h1>
      <CreationView className="flex-1" activity={activity} content={content} design={design} look={look} lang={lang} mode="live" today={today} data={data} onSubmit={submit}
        footer={<footer className="relative z-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 pb-5 pt-2 text-[.95rem] no-print" data-noexport><Link href="/" className="flex min-h-11 items-center gap-1.5 font-bold"><Logo className="h-6 w-5" />Made with Funora</Link><Link href="/explore" className="flex min-h-11 items-center underline">Make your own</Link><button type="button" className="min-h-11 underline" onClick={() => setOpen(true)}>Report</button></footer>} />
      <Modal open={open} onClose={() => setOpen(false)} title="Report this page">{state === "sent" ? <p role="status">Thank you. A moderator will look at it. If you are in danger, contact your local emergency services.</p> : <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); setState("busy"); setState((await reportPublication(slug, { reason, details }).catch(() => ({ ok: false }))).ok ? "sent" : "failed"); }}><fieldset className="grid gap-1"><legend className="label">What is wrong with it?</legend>{REASONS.map(([v, l]) => <label key={v} className="flex min-h-11 items-center gap-3"><input type="radio" name="reason" className="size-5 accent-pink" checked={reason === v} onChange={() => setReason(v)} />{l}</label>)}</fieldset><label><span className="label">Anything else we should know?</span><textarea className="field" rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} /></label>{state === "failed" && <p className="err" role="alert">The report was not sent. Try again in a few minutes.</p>}<button className="btn btn-primary" disabled={state === "busy"}>Send report</button></form>}</Modal>
    </main>
  );
}
