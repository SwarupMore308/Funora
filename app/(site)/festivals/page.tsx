import Link from "next/link";
import { notFound } from "next/navigation";
import { Motif, activityVars } from "@/components/art/art";
import { CategoryHero } from "@/components/activity/category-page";
import { Breadcrumbs } from "@/components/seo/jsonld";
import { TRADITIONS, traditionGroup } from "@/content/festivals";
import { celebrationsIn } from "@/content/registry";
import { getCatalog } from "@/lib/catalog";
import { formatDate, nextDate } from "@/lib/dates";
import { meta } from "@/lib/seo";
export const revalidate = 3600;
export const metadata = meta({ title: "Festival greetings and cards across traditions", description: "Make greetings for Diwali, Eid, Christmas, Vaisakhi, Buddha Purnima, Paryushan, Nowruz and more, with the meaning, customs and expected dates of each festival.", path: "/festivals" });
export default async function Festivals() {
  const { categories, events } = await getCatalog();
  const c = categories.find((x) => x.key === "festivals");
  if (!c) notFound();
  const all = celebrationsIn("festivals");
  return (
    <div className="shell"><Breadcrumbs items={[["Home", "/"], ["Festivals", "/festivals"]]} /><CategoryHero c={c}><nav aria-label="Traditions" className="mt-6 flex flex-wrap gap-2">{TRADITIONS.map((t) => <a key={t} href={`#${t.toLowerCase().replace(" ", "-")}`} className="rounded-xl bg-[var(--surface)] px-4 py-2 font-bold text-[var(--ink)]">{t}</a>)}</nav></CategoryHero>
      <p className="mt-6 text-muted">Dates that follow the moon or a regional calendar are marked approximate. Please confirm them locally.</p>
      {TRADITIONS.map((t) => <section key={t} id={t.toLowerCase().replace(" ", "-")} className="scroll-mt-20 pt-12"><h2 className="text-3xl">{t === "More cultures" ? "More cultures and shared days" : `${t} festivals`}</h2><ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{all.filter((f) => traditionGroup(f.tradition) === t).map((f) => { const d = nextDate(f, events); return <li key={f.key}><Link href={`/${f.section}/${f.key}`} className="flex h-full items-center gap-4 rounded-[22px] border-2 border-line p-3 hover:border-ink"><span className="grid size-24 shrink-0 place-items-center rounded-2xl" style={{ ...activityVars(f.theme), background: "var(--bg)" }}><Motif name={f.motifs[0]!} className="w-16" /></span><span><span className="block font-display text-xl font-bold leading-tight">{f.name}</span>{f.native && <span className="block">{f.native}</span>}{d && <span className="block text-muted">{formatDate(d.startsOn, { day: "numeric", month: "short", year: "numeric" })}{d.approximate ? ", approx." : ""}</span>}</span></Link></li>; })}</ul></section>)}
    </div>
  );
}
