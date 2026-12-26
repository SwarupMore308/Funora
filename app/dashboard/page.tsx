import Link from "next/link";
import { CreationCard } from "@/components/dashboard/creation-card";
import { Motif, activityVars } from "@/components/art/art";
import { Empty } from "@/components/ui/ui";
import { myCreations } from "@/lib/dashboard";
import { requireUser, userClient } from "@/lib/supabase/server";
export default async function Overview() {
  const user = await requireUser(), db = await userClient();
  const mine = db.from("creation_responses").select("id", { count: "exact", head: true });
  const [{ data: p }, { rows, total }, pubs, resp, pending, stats] = await Promise.all([db.from("profiles").select("display_name").eq("id", user.id).maybeSingle(), myCreations({ limit: 4 }), db.from("creation_publications").select("id", { count: "exact", head: true }).eq("owner_id", user.id).eq("status", "published"), mine, db.from("creation_responses").select("id", { count: "exact", head: true }).eq("status", "pending"), db.from("analytics_daily").select("event,total,creations!inner(owner_id)").eq("creations.owner_id", user.id).in("event", ["link_visit", "share"]).limit(5000)]);
  const sum = (e: string) => (stats.data ?? []).filter((x) => x.event === e).reduce((n, x) => n + x.total, 0);
  const cells: [string, number, string][] = [["Creations", total, "/dashboard/creations"], ["Published", pubs.count ?? 0, "/dashboard/creations?filter=published"], ["Link visits", sum("link_visit"), "/dashboard/creations?filter=published"], ["Shares", sum("share"), "/dashboard/creations?filter=published"], ["Responses", resp.count ?? 0, "/dashboard/responses"]];
  return <><h1 className="text-4xl font-extrabold">Hello, {p?.display_name}</h1>
    {total === 0 ? <div className="mt-8" style={activityVars("kite-day")}><Empty art={<Motif name="gift" />} title="Nothing here yet"><p>Make a card for the next birthday, or a quiz to find out who really knows you.</p><Link href="/create" className="btn btn-primary mt-5">Create something</Link></Empty></div> : <>
      {(pending.count ?? 0) > 0 && <p className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gold-soft p-4"><span className="font-bold">{pending.count} {pending.count === 1 ? "message is" : "messages are"} waiting for your approval.</span><Link href="/dashboard/responses?status=pending" className="link">Review them</Link></p>}
      <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4 rounded-[22px] bg-mist px-6 py-5">{cells.map(([l, n, h]) => <div key={l}><dt className="text-muted">{l}</dt><dd className="font-display text-4xl font-extrabold"><Link href={h} className="hover:underline">{n.toLocaleString("en-IN")}</Link></dd></div>)}</dl>
      <div className="mb-4 mt-10 flex items-end justify-between"><h2 className="text-2xl">Recent work</h2><Link href="/dashboard/creations" className="link">See all</Link></div><ul className="grid gap-3">{rows.map((c) => <CreationCard key={c.id} c={c} />)}</ul></>}</>;
}
