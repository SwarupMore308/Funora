import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Motif, activityVars } from "@/components/art/art";
import { Breadcrumbs, Faqs, JsonLd } from "@/components/seo/jsonld";
import { CATEGORY } from "@/content/categories";
import { CELEBRATIONS, celebrationsIn, getCelebration } from "@/content/registry";
import { traditionGroup } from "@/content/festivals";
import { formatsFor, getCatalog, listed } from "@/lib/catalog";
import { formatDate, nextDate } from "@/lib/dates";
import { meta } from "@/lib/seo";
import type { Celebration, Faq } from "@/types";
import { CopyButton } from "./favorite";
import { Tile } from "./tile";

type Section = "festivals" | "occasions";
export const celebrationParams = (section: Section) => () => CELEBRATIONS.filter((c) => c.section === section).map((c) => ({ [section === "festivals" ? "festival" : "occasion"]: c.key }));
const load = async (key: string) => { const c = getCelebration(key); if (!c) return null; const cat = await getCatalog(); const row = cat.activities.find((a) => a.key === `${c.key}-greeting`)!; return { c, cat, row, date: nextDate(c, cat.events) }; };
const heading = (c: Celebration) => (c.section === "festivals" || ["new-year", "valentines-day"].includes(c.key) || c.key.endsWith("day") ? `${c.name} greetings and cards` : `${c.name} wishes and invitations`);

export const celebrationMetadata = () => async ({ params }: { params: Promise<Record<string, string>> }): Promise<Metadata> => {
  const x = await load(Object.values(await params)[0]!);
  if (!x) return { title: "Page not found", robots: { index: false } };
  const { c, row, date } = x;
  const year = date && c.date.type !== undefined ? ` ${date.startsOn.slice(0, 4)}` : "";
  return meta({ title: row.override.title ?? `${c.name}${year}: ${c.tone === "reflective" ? "messages and cards" : c.invite ? "wishes and invitations" : "greetings, cards and wishes"}`, description: row.override.description ?? `Make a ${c.name} greeting with your own words and photos, then share it as a link. ${c.about}`.slice(0, 157).replace(/\s+\S*$/, "") + "…", path: `/${c.section}/${c.key}`, index: row.indexable, image: row.ogImage });
};

export const celebrationRoute = (section: Section) => async function CelebrationPage({ params }: { params: Promise<Record<string, string>> }) {
  const x = await load(Object.values(await params)[0]!);
  if (!x || (x.c.section !== section && x.c.alsoIn !== section) || !x.row.enabled) notFound();
  const { c, cat, row, date } = x;
  if (c.section !== section) permanentRedirect(`/${c.section}/${c.key}`);
  const formats = await formatsFor(c), calm = c.tone === "reflective";
  const extras = calm ? [] : (await listed((a) => ["memory-collage", "truth-or-dare", "guess-using-emojis", "digital-guestbook", "this-or-that", "group-polls"].includes(a.key))).slice(0, 4);
  const extraMessages = cat.messages.filter((m) => m.festival === c.key);
  const messages = [...new Set([...c.messages, ...(c.native_messages ?? []).map((m) => m.text), ...extraMessages.map((m) => m.message)])];
  const when = date && (date.endsOn && date.endsOn !== date.startsOn ? `${formatDate(date.startsOn, { day: "numeric", month: "long" })} to ${formatDate(date.endsOn)}` : formatDate(date.startsOn, { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
  const faqs: Faq[] = [...(c.faq ?? []), ...(date ? [{ q: `When is ${c.name} in ${date.startsOn.slice(0, 4)}?`, a: `${date.approximate ? "The expected date is" : "It falls on"} ${when}. ${date.note ?? ""} ${date.approximate ? "This date is approximate. Please confirm it with your local calendar or community." : ""}`.replace(/\s+/g, " ").trim() }] : []), { q: `Can I write my ${c.name} message in Hindi or Marathi?`, a: "Yes. Type in any language. All of the lettering styles except Love script are drawn for Devanagari, and the page's buttons can be shown in English, Hindi or Marathi." }];
  const siblings = celebrationsIn(section).filter((s) => s.key !== c.key && (section === "occasions" || traditionGroup(s.tradition) === traditionGroup(c.tradition))).slice(0, 8);
  return (
    <div className="shell">
      <Breadcrumbs items={[["Home", "/"], [CATEGORY[section].name, `/${section}`], [c.name, `/${section}/${c.key}`]]} />
      <header style={{ ...activityVars(c.theme), background: "var(--bg)", color: "var(--ink)" }} className="relative isolate overflow-hidden rounded-[30px] px-6 py-10 sm:px-12 sm:py-14">
        <svg className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M100 0v40H46Z" fill="var(--bg2)" /></svg>
        <div className="grid items-center gap-8 md:grid-cols-[1.4fr_1fr]"><div>{c.native && <p className="font-display text-2xl font-bold">{c.native}</p>}<h1 className="text-[clamp(2.4rem,6vw,4.4rem)] font-extrabold">{heading(c)}</h1>
          {when && <p className="mt-4 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-[var(--surface)] px-4 py-2 text-lg font-bold text-[var(--ink)]">{when}{date!.approximate && <span className="font-medium">(approximate)</span>}</p>}{date?.note && <p className="mt-2">{date.note}</p>}
          <div className="mt-6"><Link href={`/create/${c.key}-greeting`} className="btn btn-primary !min-h-[52px] text-lg">Make a greeting</Link></div></div>
          <div className="flex items-end justify-center"><Motif name={c.motifs[1]!} className="-mr-5 w-[26%] -rotate-12" /><Motif name={c.motifs[0]!} className="w-1/2" /><Motif name={c.motifs[2]!} className="-ml-5 w-[26%] rotate-12" /></div></div>
      </header>
      <section className="mt-14"><h2 className="text-3xl">Make something for {c.name}</h2><div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">{formats.map((a) => <Tile key={a.key} a={{ ...a, name: a.name.replace(`${c.name} `, "").replace(/^./, (m) => m.toUpperCase()) }} href={`/create/${a.key}`} />)}</div></section>
      <div className="mt-16 grid gap-12 lg:grid-cols-[1.3fr_1fr]">
        <section><h2 className="text-3xl">{section === "festivals" ? `What ${c.name} means` : `About ${c.name.toLowerCase().startsWith("new") ? c.name : `the ${c.key.endsWith("day") ? "day" : "occasion"}`}`}</h2><p className="mt-4 max-w-[64ch] text-lg">{c.about}</p>{row.body && <div className="prose-f mt-4">{row.body.split(/\n{2,}/).map((p, i) => (p.startsWith("## ") ? <h2 key={i}>{p.slice(3)}</h2> : <p key={i}>{p}</p>))}</div>}</section>
        <section><h2 className="text-3xl">{section === "festivals" ? "How people observe it" : "Ways to mark it"}</h2><ul className="mt-4 grid gap-2.5">{c.customs.map((x) => <li key={x} className="rounded-2xl bg-mist px-5 py-3">{x}</li>)}</ul></section>
      </div>
      {c.regional && <section className="mt-16"><h2 className="text-3xl">Across regions and communities</h2><dl className="mt-5 grid gap-x-10 gap-y-5 md:grid-cols-2">{c.regional.map((r) => <div key={r.place} className="border-l-[6px] border-gold pl-4"><dt className="font-display text-xl font-bold">{r.place}</dt><dd>{r.text}</dd></div>)}</dl></section>}
      <section className="mt-16 rounded-[28px] bg-gold-soft p-6 sm:p-10"><h2 className="text-3xl">{calm ? "Words you can use" : `${c.name} wishes to copy`}</h2><ul className="mt-5 grid gap-3">{messages.map((m) => <li key={m} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4"><span className="max-w-[62ch] flex-1 basis-64 text-lg">{m}</span><CopyButton text={m} /></li>)}</ul></section>
      {extras.length > 0 && <section className="mt-16"><h2 className="mb-6 text-3xl">When everyone is together</h2><div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">{extras.map((a) => <Tile key={a.key} a={a} />)}</div></section>}
      <section className="mt-16 grid gap-6 lg:grid-cols-[1fr_2fr]"><h2 className="text-3xl">Questions people ask</h2><Faqs faqs={faqs} /></section>
      <JsonLd data={{ "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <nav className="mt-16" aria-labelledby="more"><h2 id="more" className="text-2xl">{section === "festivals" ? "More festivals" : "More occasions"}</h2><ul className="mt-4 flex flex-wrap gap-2">{siblings.map((s) => <li key={s.key}><Link className="btn btn-quiet btn-sm" href={`/${s.section}/${s.key}`}>{s.name}</Link></li>)}</ul></nav>
    </div>
  );
};
