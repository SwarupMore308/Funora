import type { Metadata } from "next";
import Link from "next/link";
import { CreationCard } from "@/components/dashboard/creation-card";
import { Pager } from "@/components/dashboard/pager";
import { Motif, activityVars } from "@/components/art/art";
import { Empty } from "@/components/ui/ui";
import { myCreations, PAGE } from "@/lib/dashboard";
import { requireUser } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "My creations" };
export default async function Creations({ searchParams }: { searchParams: Promise<{ filter?: string; page?: string }> }) {
  await requireUser("/dashboard/creations");
  const s = await searchParams, page = Math.max(1, Number(s.page) || 1), filter = ["drafts", "published"].includes(s.filter ?? "") ? s.filter! : "";
  const { rows, total } = await myCreations({ filter, page });
  return <><h1 className="text-4xl font-extrabold">My creations</h1><nav aria-label="Filter" className="mt-5 flex gap-2">{([["", "All"], ["drafts", "Drafts"], ["published", "Published"]] as const).map(([k, l]) => <Link key={k} href={k ? `?filter=${k}` : "/dashboard/creations"} aria-current={filter === k ? "true" : undefined} className={`btn btn-sm ${filter === k ? "bg-ink text-white" : "btn-quiet"}`}>{l}</Link>)}</nav>
    {rows.length ? <ul className="mt-6 grid gap-3">{rows.map((c) => <CreationCard key={c.id} c={c} />)}</ul> : <div className="mt-6" style={activityVars("kite-day")}><Empty art={<Motif name="pencil" />} title={filter === "published" ? "Nothing published yet" : filter === "drafts" ? "No drafts" : "Nothing here yet"}><p>{filter === "published" ? "Open a draft and press Publish to get a link you can send." : "Pick something to make and it will be saved here as you go."}</p><Link href="/create" className="btn btn-primary mt-5">Create something</Link></Empty></div>}
    <Pager page={page} total={total} size={PAGE} href={(p) => `?${filter ? `filter=${filter}&` : ""}page=${p}`} /></>;
}
