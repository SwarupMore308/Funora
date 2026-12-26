import Link from "next/link";
import { Search } from "lucide-react";
import { Cover, Motif, activityVars } from "@/components/art/art";
import { Row, Tile } from "@/components/activity/tile";
import { Hero } from "@/components/homepage/hero";
import { TasteGame } from "@/components/homepage/taste";
import { JsonLd } from "@/components/seo/jsonld";
import { activityPath, CELEBRATIONS, celebrationsIn } from "@/content/registry";
import { getCatalog, listed } from "@/lib/catalog";
import { formatDate, nextDate } from "@/lib/dates";
import { abs } from "@/lib/env";
import { meta } from "@/lib/seo";

export const revalidate = 3600;
export const metadata = meta({ title: "Funora: make greetings, quizzes and games to share", description: "Create beautiful greetings, fun quizzes, interactive games and unforgettable surprises, and share them with one link. Free, no app needed.", path: "/", absolute: true });

const Head = ({ title, href, all, text }: { title: string; href?: string; all?: string; text?: string }) => <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2"><div><h2 className="text-[clamp(1.9rem,4.2vw,2.9rem)]">{title}</h2>{text && <p className="mt-1 max-w-xl text-muted">{text}</p>}</div>{href && <Link href={href} className="link">{all}</Link>}</div>;

export default async function HomePage() {
  const [{ categories, events }, acts] = await Promise.all([getCatalog(), listed()]);
  const pick = (cat: string, n: number, first?: (a: (typeof acts)[number]) => boolean) => { const xs = acts.filter((a) => a.category === cat); return [...xs.filter((a) => first?.(a) ?? (a.featured || a.trending)), ...xs].filter((a, i, all) => all.indexOf(a) === i).slice(0, n); };
  const trending = acts.filter((a) => a.trending).slice(0, 8), greetings = pick("greetings", 5), quizzes = pick("quizzes", 4, (a) => /couple|friend/.test(a.tags.join())), games = pick("games", 4), studio = pick("creative-studio", 5);
  const recent = [...acts].sort((a, b) => b.addedOn.localeCompare(a.addedOn)).slice(0, 6);
  const upcoming = CELEBRATIONS.map((c) => ({ c, d: nextDate(c, events) })).filter((x) => x.d).sort((a, b) => a.d!.startsOn.localeCompare(b.d!.startsOn)).slice(0, 6);
  return (
    <>
      <JsonLd data={{ "@type": "WebSite", name: "Funora", url: abs("/"), potentialAction: { "@type": "SearchAction", target: `${abs("/explore")}?q={search_term_string}`, "query-input": "required name=search_term_string" } }} />
      <JsonLd data={{ "@type": "Organization", name: "Funora", url: abs("/"), logo: abs("/icon.svg"), slogan: "Create. Share. Play. Connect." }} />
      <Hero />
      <section className="shell -mt-7 relative z-10" aria-label="Search"><form action="/explore" role="search" className="flex items-center gap-2 rounded-[20px] border-2 border-ink bg-white p-2"><Search className="ml-2 shrink-0" aria-hidden="true" /><input name="q" type="search" className="min-h-12 w-full min-w-0 bg-transparent px-1 text-lg outline-none" placeholder="What is the moment? Birthday, Holi, farewell…" aria-label="Search activities" maxLength={60} /><button className="btn btn-primary">Search</button></form></section>

      <section className="shell mt-16"><Head title="Trending right now" href="/trending" all="See all trending" /><div className="rail">{trending.map((a) => <Tile key={a.key} a={a} tall />)}</div></section>

      <section className="shell mt-16"><Head title="What are you in the mood for?" /><ul className="grid grid-cols-2 gap-3 lg:grid-cols-12">{categories.map((c, i) => <li key={c.key} className={`${["lg:col-span-5", "lg:col-span-4", "lg:col-span-3", "lg:col-span-3", "lg:col-span-4", "lg:col-span-5", "lg:col-span-12"][i]} ${i === 0 || i === 5 ? "col-span-2" : ""} ${i === 6 ? "col-span-2 lg:col-span-12" : ""}`}><Link href={`/${c.key}`} style={{ ...activityVars(c.theme), background: "var(--bg)", color: "var(--ink)" }} className="group relative flex min-h-48 flex-col justify-end overflow-hidden rounded-[24px] p-5 lg:min-h-56"><Motif name={c.motifs[0]!} className="absolute -right-2 -top-2 w-20 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 lg:w-44" /><span className="relative max-w-[17rem]"><span className="block font-display text-[1.7rem] font-extrabold leading-none lg:text-4xl">{c.name}</span><span className="mt-1.5 block leading-snug">{c.short}</span></span></Link></li>)}</ul></section>

      <section className="shell mt-20"><Head title="Popular greetings" href="/greetings" all="All greetings" /><div className="grid gap-8 lg:grid-cols-2">{greetings[0] && <Link href={activityPath(greetings[0])} className="group block"><span className="block overflow-hidden rounded-[26px]"><Cover activity={greetings[0]} className="aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-[1.03]" /></span><h3 className="mt-4 text-3xl">{greetings[0].name}</h3><p className="mt-1 max-w-[56ch] text-muted">{greetings[0].intro}</p></Link>}<div className="grid content-center gap-6">{greetings.slice(1).map((a) => <Row key={a.key} a={a} />)}</div></div></section>

      <section className="mt-20 bg-pink-soft py-14"><div className="shell"><Head title="For friends and couples" text="Write the questions yourself. They get one link, you get their answers." href="/quizzes" all="All quizzes" /><div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4">{quizzes.map((a) => <Tile key={a.key} a={a} />)}</div></div></section>

      <section className="shell mt-20"><Head title="Games for the whole room" href="/games" all="All games" /><div className="grid items-start gap-8 lg:grid-cols-[1.25fr_1fr]"><TasteGame /><div className="grid gap-2">{games.map((a) => <Row key={a.key} a={a} />)}</div></div></section>

      <section className="mt-20 overflow-hidden bg-gold-soft py-14"><div className="shell"><Head title="Fresh from the creative studio" text="Prints, collages and very official certificates." href="/creative-studio" all="Open the studio" /><div className="rail !auto-cols-[minmax(14rem,1fr)] !gap-6 px-1 pt-3">{studio.map((a, i) => <Link key={a.key} href={activityPath(a)} className={`block bg-white p-3 pb-5 shadow-[0_3px_12px_rgb(42_22_80/.14)] transition-transform hover:rotate-0 ${["-rotate-2", "rotate-1", "-rotate-1", "rotate-2", "-rotate-1"][i]}`}><Cover activity={a} className="aspect-[5/6] w-full" /><h3 className="mt-4 text-center text-xl">{a.name}</h3></Link>)}</div></div></section>

      <section className="shell mt-20"><Head title="Coming up on the calendar" text="Festivals and occasions across traditions. Dates that depend on the moon are marked as approximate." href="/festivals" all="All festivals" /><ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{upcoming.map(({ c, d }) => <li key={c.key}><Link href={`/${c.section}/${c.key}`} style={{ ...activityVars(c.theme), background: "var(--bg)", color: "var(--ink)" }} className="flex items-center gap-4 rounded-[22px] p-4"><span className="grid w-[4.6rem] shrink-0 overflow-hidden rounded-2xl bg-white text-center text-ink"><span className="bg-ink py-0.5 font-bold text-white">{formatDate(d!.startsOn, { month: "short" })}</span><span className="font-display text-4xl font-extrabold leading-[1.25]">{formatDate(d!.startsOn, { day: "numeric" })}</span></span><span className="flex-1"><span className="block font-display text-2xl font-bold leading-tight">{c.name}</span><span>{d!.approximate ? "Approximate date" : formatDate(d!.startsOn, { weekday: "long" })}</span></span><Motif name={c.motifs[0]!} className="w-16 shrink-0" /></Link></li>)}</ol></section>

      <section className="shell mt-20"><Head title="Once-in-a-while days" href="/occasions" all="All occasions" /><ul className="flex flex-wrap gap-2.5">{celebrationsIn("occasions").map((c) => <li key={c.key}><Link href={`/${c.section}/${c.key}`} className="flex items-center gap-2 rounded-full border-2 border-line py-1.5 pl-2 pr-5 font-display text-lg font-bold hover:border-ink" style={activityVars("kite-day")}><Motif name={c.motifs[0]!} className="size-11" />{c.name}</Link></li>)}</ul></section>

      <section className="shell mt-20"><Head title="Recently added" /><div className="grid gap-x-8 gap-y-2 md:grid-cols-2 lg:grid-cols-3">{recent.map((a) => <Row key={a.key} a={a} />)}</div></section>

      <section className="shell mt-20"><div className="rounded-[30px] bg-sky-soft px-6 py-12 sm:px-12"><h2 className="text-[clamp(1.9rem,4.2vw,2.9rem)]">How Funora works</h2><ol className="mt-8 grid gap-8 md:grid-cols-3">{([["Pick a moment", "Choose a card, quiz, game or page. Everything starts filled in, so you are never facing a blank screen.", "kite"], ["Make it yours", "Change the words, photos, colours and lettering, and watch the preview change as you type.", "pencil"], ["Send one link", "Publish and share it on WhatsApp or as a QR code. Friends open it and take part without signing up.", "envelope"]] as const).map(([t, d, m], i) => <li key={t}><Motif name={m} className="w-20" style={activityVars("kite-day")} /><h3 className="mt-3 text-2xl">{i + 1}. {t}</h3><p className="mt-1">{d}</p></li>)}</ol><Link href="/create" className="btn btn-primary mt-9">Create something</Link></div></section>
    </>
  );
}
