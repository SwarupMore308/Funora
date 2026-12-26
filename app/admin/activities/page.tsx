import type { Metadata } from "next";
import Link from "next/link";
import { CategoryForm, SeoEditor, Switch } from "@/components/dashboard/admin-ui";
import { Pager } from "@/components/dashboard/pager";
import { getActivity } from "@/content/registry";
import { requireAdmin } from "@/lib/admin";
export const metadata: Metadata = { title: "Activities" };
const SIZE = 40;
export default async function Activities({ searchParams }: { searchParams: Promise<{ category?: string; page?: string; q?: string }> }) {
  const db = await requireAdmin(), s = await searchParams, page = Math.max(1, Number(s.page) || 1), q = (s.q ?? "").replace(/[%_,()]/g, "").slice(0, 40);
  const { data: cats } = await db.from("categories").select("*").order("sort_order");
  let query = db.from("activities").select("*", { count: "exact" }).order("category_key").order("name").range((page - 1) * SIZE, page * SIZE - 1);
  if (s.category) query = query.eq("category_key", s.category);
  if (q) query = query.ilike("name", `%${q}%`);
  const { data, count } = await query;
  const href = (p: number) => `?${new URLSearchParams({ ...(s.category ? { category: s.category } : {}), ...(q ? { q } : {}), page: String(p) })}`;
  return <><h1 className="text-4xl font-extrabold">Activities</h1><details className="mt-5"><summary className="link">Edit categories</summary><div className="mt-3 grid gap-3">{(cats ?? []).map((c) => <CategoryForm key={c.key + c.updated_at} k={c.key} name={c.name} description={c.description} enabled={c.is_enabled} order={c.sort_order} />)}</div></details>
    <form className="mt-5 flex max-w-md gap-2"><input name="q" defaultValue={q} className="field" placeholder="Find an activity" aria-label="Find an activity" /><button className="btn btn-quiet">Find</button></form>
    <nav aria-label="Category" className="mt-4 flex flex-wrap gap-2"><Link href="/admin/activities" className={`btn btn-sm ${!s.category ? "bg-ink text-white" : "btn-quiet"}`}>All</Link>{(cats ?? []).map((c) => <Link key={c.key} href={`?category=${c.key}`} className={`btn btn-sm ${s.category === c.key ? "bg-ink text-white" : "btn-quiet"}`}>{c.name}</Link>)}</nav>
    <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead><tr className="border-b-2 border-line">{["Activity", "On", "Featured", "Trending", "In search", ""].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead><tbody>{(data ?? []).map((a) => { const reg = getActivity(a.key); return <tr key={a.key} className="border-b border-line"><td className="p-2"><span className="font-bold">{a.name}</span><br /><span className="text-muted">{a.category_key}</span></td>{(["is_enabled", "is_featured", "is_trending", "is_indexable"] as const).map((f) => <td key={f} className="p-2"><Switch key={String(a[f])} on={a[f]} label={`${a.name}: ${f.slice(3)}`} action={{ fn: "flag", key: a.key, flag: f }} /></td>)}<td className="p-2"><SeoEditor key={a.updated_at} k={a.key} name={a.name} fixedSlug={!!reg?.celebration} initial={{ slug: a.slug_override ?? "", seoTitle: a.seo_title ?? "", seoDescription: a.seo_description ?? "", body: a.body_override ?? "", ogImage: a.og_image_url ?? "", faqs: ((a.faqs_override ?? []) as { q: string; a: string }[]).map((x) => `Q: ${x.q}\n${x.a}`).join("\n\n") }} /></td></tr>; })}</tbody></table></div>
    <p className="hint mt-4">Festival and occasion pages take their page text, search setting and on/off state from their “greeting page” row.</p><Pager page={page} total={count ?? 0} size={SIZE} href={href} /></>;
}
