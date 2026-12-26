import Link from "next/link";
import { getCatalog, listed } from "@/lib/catalog";
import { Motif, activityVars } from "@/components/art/art";
import { meta } from "@/lib/seo";
export const revalidate = 3600;
export const metadata = meta({ title: "Create something", description: "Pick what to make: a card, a letter, a quiz, a game, a collage or a page for your group.", path: "/create", index: false });
export default async function CreateIndex() {
  const [{ categories }, all] = await Promise.all([getCatalog(), listed()]);
  return <div className="shell pt-8"><h1 className="text-[clamp(2.3rem,5.6vw,3.8rem)] font-extrabold">What are you making?</h1><p className="mt-2 text-lg text-muted">Everything starts filled in. You change what you like.</p>{categories.filter((c) => c.key !== "festivals" && c.key !== "occasions").map((c) => <section key={c.key} className="mt-10"><h2 className="mb-3 text-2xl">{c.name}</h2><ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{all.filter((a) => a.category === c.key).map((a) => <li key={a.key}><Link href={`/create/${a.key}`} className="flex items-center gap-3 rounded-2xl border-2 border-line p-2 hover:border-ink"><span className="grid size-16 shrink-0 place-items-center rounded-xl" style={{ ...activityVars(a.theme), background: "var(--bg)" }}><Motif name={a.motifs[0]!} className="w-11" /></span><span className="font-display text-lg font-bold leading-tight">{a.name}</span></Link></li>)}</ul></section>)}<section className="mt-10 flex flex-wrap gap-3"><Link className="btn btn-gold" href="/festivals">For a festival</Link><Link className="btn btn-gold" href="/occasions">For an occasion</Link></section></div>;
}
