import type { Metadata } from "next";
import Link from "next/link";
import { Tile } from "@/components/activity/tile";
import { Motif, activityVars } from "@/components/art/art";
import { Breadcrumbs } from "@/components/seo/jsonld";
import { CELEBRATIONS, activityPath } from "@/content/registry";
import { getCatalog, listed } from "@/lib/catalog";
import { meta } from "@/lib/seo";
import type { Activity } from "@/types";

const PER = 24;
type Q = { searchParams: Promise<{ q?: string; category?: string; page?: string }> };
const read = async (p: Q["searchParams"]) => { const s = await p; return { q: String(s.q ?? "").slice(0, 60).trim(), category: String(s.category ?? ""), page: Math.max(1, Math.min(50, Number(s.page) || 1)) }; };
export async function generateMetadata({ searchParams }: Q): Promise<Metadata> {
  const s = await read(searchParams);
  return meta({ title: s.page > 1 ? `Explore everything, page ${s.page}` : "Explore every greeting, quiz and game", description: "Browse all of Funora: greetings, quizzes, party games, creative tools, social pages, festivals and occasions.", path: s.page > 1 ? `/explore?page=${s.page}` : "/explore", index: !s.q && !s.category });
}

export default async function Explore({ searchParams }: Q) {
  const s = await read(searchParams), { categories } = await getCatalog();
  // Festivals and occasions appear in search as one entry each, linking to their page.
  const days = CELEBRATIONS.map((c): Activity => ({ key: `${c.key}-greeting`, slug: c.key, celebration: c.key, category: c.section, name: c.name, tagline: c.greeting, intro: c.about, goodFor: [], engine: "greeting", mode: "card", motifs: c.motifs, theme: c.theme, tags: [c.tradition.toLowerCase(), c.section, "wishes", "greeting", "card"], defaults: {}, faqs: [], addedOn: "" }));
  const words = s.q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const score = (a: Activity) => words.reduce((n, w) => n + (a.name.toLowerCase().includes(w) ? 6 : 0) + (a.tags.some((t) => t.includes(w)) ? 4 : 0) + (a.tagline.toLowerCase().includes(w) ? 2 : 0) + (a.intro.toLowerCase().includes(w) ? 1 : 0), 0);
  let all: Activity[] = [...(await listed()), ...days].filter((a) => !s.category || a.category === s.category);
  if (words.length) all = all.map((a) => [a, score(a)] as const).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1]).map(([a]) => a);
  const pages = Math.max(1, Math.ceil(all.length / PER)), page = Math.min(s.page, pages), show = all.slice((page - 1) * PER, page * PER);
  const href = (category: string, p = 1) => { const u = new URLSearchParams(); if (s.q) u.set("q", s.q); if (category) u.set("category", category); if (p > 1) u.set("page", String(p)); const x = u.toString(); return x ? `/explore?${x}` : "/explore"; };
  const chip = (on: boolean) => `btn btn-sm ${on ? "bg-ink text-white" : "btn-quiet"}`;
  return (
    <div className="shell">
      <Breadcrumbs items={[["Home", "/"], ["Explore", "/explore"]]} />
      <h1 className="text-[clamp(2.3rem,5.6vw,3.8rem)] font-extrabold">{s.q ? `Results for “${s.q}”` : "Explore everything"}</h1>
      <form role="search" className="mt-5 flex max-w-2xl gap-2"><input name="q" type="search" defaultValue={s.q} className="field" placeholder="Birthday, Eid, couple, poll…" aria-label="Search activities" maxLength={60} />{s.category && <input type="hidden" name="category" value={s.category} />}<button className="btn btn-primary">Search</button></form>
      <nav aria-label="Filter by category" className="mt-5 flex flex-wrap gap-2"><Link href={href("")} aria-current={!s.category ? "true" : undefined} className={chip(!s.category)}>All</Link>{categories.map((c) => <Link key={c.key} href={href(c.key)} aria-current={s.category === c.key ? "true" : undefined} className={chip(s.category === c.key)}>{c.name}</Link>)}</nav>
      <p className="mt-6 text-muted" role="status">{all.length} {all.length === 1 ? "result" : "results"}</p>
      {show.length ? <div className="mt-4 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{show.map((a) => <Tile key={a.key} a={a} href={activityPath(a)} h="h2" />)}</div>
        : <div className="mt-6 rounded-[22px] bg-mist px-6 py-14 text-center" style={activityVars("kite-day")}><Motif name="kite" className="mx-auto w-24" /><h2 className="mt-3 text-2xl">Nothing matches that yet</h2><p className="mt-1">Try a simpler word such as birthday, quiz or wedding, or <Link className="link" href="/explore">see everything</Link>.</p></div>}
      {pages > 1 && <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-2">{Array.from({ length: pages }, (_, i) => i + 1).map((n) => <Link key={n} href={href(s.category, n)} aria-current={n === page ? "page" : undefined} aria-label={`Page ${n}`} className={`grid size-11 place-items-center rounded-xl font-bold ${n === page ? "bg-ink text-white" : "border-2 border-line"}`}>{n}</Link>)}</nav>}
    </div>
  );
}
