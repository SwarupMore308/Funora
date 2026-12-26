import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { CategoryKey } from "@/types";
import { EXPORTABLE, getFields } from "@/engines/fields";
import { Motif, activityVars } from "@/components/art/art";
import { Breadcrumbs, Faqs, JsonLd } from "@/components/seo/jsonld";
import { CATEGORY } from "@/content/categories";
import { howFor } from "@/content/how";
import { activityPath, related } from "@/content/registry";
import { findBySlug, getCatalog, listed } from "@/lib/catalog";
import { cleanContent, defaultDesign } from "@/lib/content";
import { todayIST } from "@/lib/dates";
import { meta } from "@/lib/seo";
import { Demo } from "./demo";
import { FavoriteButton } from "./favorite";
import { Tile } from "./tile";

type Params = { params: Promise<{ activity: string }> };
export const activityParams = (category: CategoryKey) => async () => (await listed((a) => a.category === category)).map((a) => ({ activity: a.slug }));
export const activityMetadata = (category: CategoryKey) => async ({ params }: Params): Promise<Metadata> => {
  const hit = await findBySlug(category, (await params).activity);
  if (!hit) return { title: "Page not found", robots: { index: false } };
  const a = hit.activity;
  return meta({ title: a.seoTitle, description: a.seoDescription, path: activityPath(a), index: a.indexable, image: a.ogImage });
};

export const activityRoute = (category: CategoryKey) => async function ActivityPage({ params }: Params) {
  const hit = await findBySlug(category, (await params).activity);
  if (!hit) notFound();
  const { activity: a } = hit;
  if (hit.moved) permanentRedirect(activityPath(a));
  const { themes, activities } = await getCatalog();
  const cat = CATEGORY[a.category], how = howFor(a), game = a.engine === "game";
  const demo = <Demo activity={{ key: a.key, name: a.name, engine: a.engine, mode: a.mode, motifs: a.motifs }} content={cleanContent(a.engine, a.mode, a.defaults)} design={defaultDesign(a)} themes={themes} today={todayIST()} wide={game} />;
  const cta = <div className="mt-7 flex flex-wrap gap-3">{game && <a href="#play" className="btn btn-gold !min-h-[52px] text-lg">Play now</a>}<Link href={`/create/${a.key}`} className="btn btn-primary !min-h-[52px] text-lg">{game ? "Make your own version" : "Make yours"}</Link><FavoriteButton activityKey={a.key} /></div>;
  const near = related(a).flatMap((r) => activities.find((x) => x.key === r.key && x.enabled) ?? []);
  const fields = getFields(a.engine, a.mode).map((f) => f.label.replace(/[?…]/g, "").toLowerCase());
  return (
    <div className="shell">
      <Breadcrumbs items={[["Home", "/"], [cat.name, `/${cat.key}`], [a.name, activityPath(a)]]} />
      <div className={`grid items-center gap-10 pt-4 ${game ? "" : "lg:grid-cols-[1.15fr_1fr]"}`}>
        <div className={game ? "grid items-center gap-8 md:grid-cols-[1fr_auto]" : ""}><div><h1 className="text-[clamp(2.1rem,6vw,4.2rem)] font-extrabold [overflow-wrap:anywhere]">{a.name}</h1><p className="mt-2 font-display text-[1.45rem] font-medium leading-snug">{a.tagline}</p><p className="mt-5 max-w-[62ch] text-lg">{a.intro}</p>{cta}</div>{game && <div className="hidden w-60 md:block" style={activityVars(a.theme)}><Motif name={a.motifs[0]!} /></div>}</div>
        <div id="play" className="scroll-mt-20">{demo}<p className="mt-3 text-center text-muted">{game ? "This is the real game with our cards." : "This is a working example. Tap around."}</p></div>
      </div>
      <div className="mt-16 grid gap-12 lg:grid-cols-2">
        <section><h2 className="text-3xl">How it works</h2><ol className="mt-5 grid gap-4">{how.map((x, i) => <li key={x} className="flex gap-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gold font-display text-xl font-extrabold">{i + 1}</span><span className="pt-1.5 text-lg">{x}</span></li>)}</ol></section>
        <section><h2 className="text-3xl">Good for</h2><ul className="mt-5 grid gap-3">{a.goodFor.map((x) => <li key={x} className="rounded-2xl bg-mist px-5 py-3.5 text-lg">{x}</li>)}</ul></section>
      </div>
      <section className="mt-16 rounded-[28px] bg-sky-soft p-6 sm:p-10"><h2 className="text-3xl">What you can change</h2><p className="mt-3 max-w-[70ch] text-lg">The words and content: {fields.slice(0, -1).join(", ")} and {fields.at(-1)}. The look: {themes.length} themes, borrowed colours, seven lettering styles including Devanagari, stickers, animation and optional music. {EXPORTABLE.has(`${a.engine}:${a.mode}`) ? "You can share it as a link or download it as a PNG or PDF." : "It is shared as a link that opens on any phone."}</p></section>
      {a.body && <section className="prose-f mt-14">{a.body.split(/\n{2,}/).map((p, i) => (p.startsWith("## ") ? <h2 key={i}>{p.slice(3)}</h2> : <p key={i}>{p}</p>))}</section>}
      <section className="mt-16 grid gap-6 lg:grid-cols-[1fr_2fr]"><h2 className="text-3xl">Questions people ask</h2><Faqs faqs={a.allFaqs} /></section>
      <JsonLd data={{ "@type": "FAQPage", mainEntity: a.allFaqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <section className="mt-16"><h2 className="mb-6 text-3xl">You might also like</h2><div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">{near.map((r) => <Tile key={r.key} a={r} />)}</div></section>
      <section className="mt-16 rounded-[28px] bg-gold-soft px-6 py-12 text-center"><h2 className="text-[clamp(1.8rem,4vw,2.8rem)]">{game ? "Got better questions than ours?" : "Ready when you are"}</h2><p className="mt-2 text-lg">{game ? "Add your own and send the game to your group." : "It starts filled in, so you only change what you want."}</p><Link href={`/create/${a.key}`} className="btn btn-primary mt-6 !whitespace-normal text-center">Start with {a.name.replace(/[?]/g, "")}</Link></section>
    </div>
  );
};
