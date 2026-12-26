import type { Metadata } from "next";
import { DeleteRow, Switch, TemplateForm, ThemeForm } from "@/components/dashboard/admin-ui";
import { getActivity } from "@/content/registry";
import { requireAdmin } from "@/lib/admin";
export const metadata: Metadata = { title: "Templates and themes" };
export default async function Templates() {
  const db = await requireAdmin();
  const [{ data: t }, { data: themes }, { data: mine }] = await Promise.all([db.from("activity_templates").select("id,name,activity_key,is_enabled").order("activity_key"), db.from("themes").select("key,name,tokens,is_builtin,is_enabled").order("sort_order"), db.from("creations").select("id,title").order("updated_at", { ascending: false }).limit(50)]);
  return <><h1 className="text-4xl font-extrabold">Templates and themes</h1><section className="mt-8"><h2 className="text-2xl">Add a template</h2><p className="mb-3 mt-1 text-muted">Make something in the editor, then turn it into a starting point for everyone. Photos are left out.</p>{mine?.length ? <TemplateForm mine={mine} /> : <p>You have no creations yet. Make one first.</p>}</section>
    <section className="mt-10"><h2 className="mb-3 text-2xl">Templates</h2><ul className="grid gap-2">{(t ?? []).map((x) => <li key={x.id} className="panel flex flex-wrap items-center gap-4 p-3"><span className="flex-1"><strong>{x.name}</strong><br /><span className="text-muted">{getActivity(x.activity_key)?.name}</span></span><Switch on={x.is_enabled} label={`Show ${x.name}`} action={{ fn: "template", id: x.id }} /><DeleteRow kind="template" id={x.id} what={`“${x.name}”`} /></li>)}</ul></section>
    <section className="mt-10"><h2 className="mb-3 text-2xl">Add a theme</h2><ThemeForm /></section>
    <section className="mt-10"><h2 className="mb-3 text-2xl">Themes</h2><ul className="grid gap-2 sm:grid-cols-2">{(themes ?? []).map((x) => { const p = (x.tokens as { palette?: Record<string, string> }).palette ?? {}; return <li key={x.key} className="panel flex items-center gap-3 p-3"><span className="flex h-10 w-20 shrink-0 overflow-hidden rounded-lg" aria-hidden="true">{["bg", "surface", "a", "b", "c"].map((k) => <span key={k} className="flex-1" style={{ background: p[k] }} />)}</span><strong className="flex-1">{x.name}</strong><Switch on={x.is_enabled} label={`Show ${x.name}`} action={{ fn: "theme", id: x.key }} />{!x.is_builtin && <DeleteRow kind="theme" id={x.key} what={`“${x.name}”`} />}</li>; })}</ul></section></>;
}
