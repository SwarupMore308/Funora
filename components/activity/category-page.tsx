import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CategoryKey } from "@/types";
import { Motif, activityVars } from "@/components/art/art";
import { Breadcrumbs } from "@/components/seo/jsonld";
import { CATEGORY } from "@/content/categories";
import { getCatalog, listed } from "@/lib/catalog";
import { meta } from "@/lib/seo";
import { Tile } from "./tile";

const TITLES: Partial<Record<CategoryKey, string>> = { greetings: "Greeting cards, letters and invitations to make online", quizzes: "Make a quiz for friends, couples and family", games: "Party games to play on one phone", "creative-studio": "Creative studio: collages, certificates, name art and more", social: "Question boxes, polls and guestbooks to share" };
export const categoryMetadata = (key: CategoryKey) => async (): Promise<Metadata> => { const c = (await getCatalog()).categories.find((x) => x.key === key); return c ? meta({ title: TITLES[key] ?? c.name, description: c.description, path: `/${key}` }) : { title: "Page not found", robots: { index: false } }; };
export const CategoryHero = ({ c, title, children }: { c: { key: CategoryKey; motifs: string[]; theme: string; headline: string; description: string }; title?: string; children?: React.ReactNode }) => (
  <header style={{ ...activityVars(c.theme), background: "var(--bg)", color: "var(--ink)" }} className="relative isolate overflow-hidden rounded-[30px] px-6 py-10 sm:px-12 sm:py-14"><svg className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M100 0v40H46Z" fill="var(--bg2)" /></svg><div className="grid items-center gap-6 md:grid-cols-[1.5fr_1fr]"><div><h1 className="text-[clamp(2.3rem,5.6vw,4rem)] font-extrabold">{title ?? c.headline}</h1><p className="mt-4 max-w-[52ch] text-lg">{c.description}</p>{children}</div><div className="hidden items-end justify-center md:flex"><Motif name={c.motifs[1]!} className="-mr-4 w-24 -rotate-12" /><Motif name={c.motifs[0]!} className="w-48" /><Motif name={c.motifs[2]!} className="-ml-4 w-24 rotate-12" /></div></div></header>);

export const categoryRoute = (key: CategoryKey) => async function CategoryPage() {
  const c = (await getCatalog()).categories.find((x) => x.key === key);
  if (!c) notFound();
  const acts = await listed((a) => a.category === key || !!a.alsoIn?.includes(key));
  return <div className="shell"><Breadcrumbs items={[["Home", "/"], [CATEGORY[key].name, `/${key}`]]} /><CategoryHero c={c} /><div className="mt-12 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{acts.map((a) => <Tile key={a.key} a={a} h="h2" />)}</div></div>;
};
