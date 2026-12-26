import type { Metadata } from "next";
import Link from "next/link";
import { ResponseCard, type ResponseRow } from "@/components/dashboard/response-card";
import { Pager } from "@/components/dashboard/pager";
import { Motif, activityVars } from "@/components/art/art";
import { Empty } from "@/components/ui/ui";
import { requireUser, userClient } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Responses" };
const SIZE = 30;
export default async function Responses({ searchParams }: { searchParams: Promise<{ creation?: string; status?: string; page?: string }> }) {
  await requireUser("/dashboard/responses");
  const s = await searchParams, page = Math.max(1, Number(s.page) || 1), creation = /^[0-9a-f-]{36}$/.test(s.creation ?? "") ? s.creation! : "", pending = s.status === "pending";
  const db = await userClient();
  let q = db.from("creation_responses").select("id,kind,display_name,payload,score,max_score,status,owner_reply,created_at,creations!inner(id,title,activity_key,content)", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1);
  if (creation) q = q.eq("creation_id", creation);
  if (pending) q = q.eq("status", "pending");
  const { data, count } = await q;
  const rows = (data ?? []) as unknown as ResponseRow[];
  const picked = creation ? (await db.from("creations").select("title").eq("id", creation).maybeSingle()).data : null;
  const guests = creation && rows[0]?.kind === "rsvp" ? (await db.from("creation_responses").select("payload").eq("creation_id", creation).eq("kind", "rsvp")).data ?? [] : [];
  const coming = guests.filter((g) => g.payload.attending === "yes").reduce((n, g) => n + (g.payload.guests ?? 1), 0), maybe = guests.filter((g) => g.payload.attending === "maybe").reduce((n, g) => n + (g.payload.guests ?? 1), 0);
  const link = (st: string) => { const u = new URLSearchParams(); if (creation) u.set("creation", creation); if (st) u.set("status", st); return `/dashboard/responses?${u}`; };
  return <><h1 className="text-4xl font-extrabold">Responses</h1>{picked && <p className="mt-2 text-lg">For <strong>{picked.title}</strong>. <Link className="link" href="/dashboard/responses">See all responses</Link></p>}
    <nav aria-label="Filter" className="mt-5 flex gap-2"><Link href={link("")} aria-current={!pending ? "true" : undefined} className={`btn btn-sm ${!pending ? "bg-ink text-white" : "btn-quiet"}`}>All</Link><Link href={link("pending")} aria-current={pending ? "true" : undefined} className={`btn btn-sm ${pending ? "bg-ink text-white" : "btn-quiet"}`}>Waiting for approval</Link></nav>
    {guests.length > 0 && <p className="mt-6 rounded-2xl bg-leaf-soft p-5 text-lg"><strong>{coming}</strong> {coming === 1 ? "person is" : "people are"} coming and <strong>{maybe}</strong> might.</p>}
    {rows.length ? <ul className="mt-6 grid gap-3">{rows.map((r) => <ResponseCard key={r.id} r={r} showTitle={!creation} />)}</ul> : <div className="mt-6" style={activityVars("kite-day")}><Empty art={<Motif name="speech" />} title={pending ? "All caught up" : "No responses yet"}><p>{pending ? "New messages that need your approval will wait here." : "When someone answers a quiz, votes or writes to you, it shows up here. Share your link to get things going."}</p></Empty></div>}
    <Pager page={page} total={count ?? 0} size={SIZE} href={(p) => `${link(pending ? "pending" : "")}&page=${p}`} /></>;
}
