import "server-only";
import { getActivity } from "@/content/registry";
import { userClient } from "@/lib/supabase/server";
export interface CreationRow { id: string; title: string; activityKey: string; updatedAt: string; slug: string | null; status: "draft" | "published" | "unpublished" | "expired" | "blocked"; responses: number; visits: number; hasChanges: boolean }
type Pub = { slug: string; status: string; moderation_status: string; expires_at: string | null; updated_at: string };

export const PAGE = 24;
export async function myCreations(opts: { filter?: string; page?: number; limit?: number } = {}): Promise<{ rows: CreationRow[]; total: number }> {
  const db = await userClient(), size = opts.limit ?? PAGE, from = ((opts.page ?? 1) - 1) * size;
  const join = opts.filter === "published" ? "creation_publications!inner" : "creation_publications";
  let q = db.from("creations").select(`id,title,activity_key,updated_at,${join}(slug,status,moderation_status,expires_at,updated_at),creation_responses(count)`, { count: "exact" }).order("updated_at", { ascending: false }).range(from, from + size - 1);
  if (opts.filter === "published") q = q.eq("creation_publications.status", "published");
  if (opts.filter === "drafts") q = q.is("creation_publications", null);
  const { data, count, error } = await q;
  if (error) throw new Error(error.message);
  const list = (data ?? []) as unknown as { id: string; title: string; activity_key: string; updated_at: string; creation_publications: Pub | Pub[] | null; creation_responses: { count: number }[] }[];
  const visits = new Map<string, number>();
  if (list.length) for (const r of (await db.from("analytics_daily").select("creation_id,total").eq("event", "link_visit").in("creation_id", list.map((x) => x.id)).limit(5000)).data ?? []) visits.set(r.creation_id, (visits.get(r.creation_id) ?? 0) + r.total);
  return { total: count ?? 0, rows: list.filter((c) => getActivity(c.activity_key)).map((c): CreationRow => {
    const p = Array.isArray(c.creation_publications) ? c.creation_publications[0] : c.creation_publications;
    const status = !p ? "draft" : p.moderation_status === "blocked" ? "blocked" : p.status !== "published" ? "unpublished" : p.expires_at && Date.parse(p.expires_at) < Date.now() ? "expired" : "published";
    return { id: c.id, title: c.title, activityKey: c.activity_key, updatedAt: c.updated_at, slug: p?.slug ?? null, status, responses: c.creation_responses[0]?.count ?? 0, visits: visits.get(c.id) ?? 0, hasChanges: !!p && Date.parse(c.updated_at) - Date.parse(p.updated_at) > 2000 };
  }) };
}
