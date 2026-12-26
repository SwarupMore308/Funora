import Link from "next/link";
import { notFound } from "next/navigation";
import { Motif, activityVars } from "@/components/art/art";
import { CategoryHero } from "@/components/activity/category-page";
import { Breadcrumbs } from "@/components/seo/jsonld";
import { celebrationsIn } from "@/content/registry";
import { getCatalog } from "@/lib/catalog";
import { formatDate, nextDate } from "@/lib/dates";
import { meta } from "@/lib/seo";
export const revalidate = 3600;
export const metadata = meta({ title: "Wishes, cards and invitations for special occasions", description: "Weddings, engagements, graduations, farewells, new homes, retirements, and days for parents, teachers and friends. Make a wish, letter or invitation and share the link.", path: "/occasions" });
export default async function Occasions() {
  const { categories, events } = await getCatalog();
  const c = categories.find((x) => x.key === "occasions");
  if (!c) notFound();
  return <div className="shell"><Breadcrumbs items={[["Home", "/"], ["Occasions", "/occasions"]]} /><CategoryHero c={c} /><ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{celebrationsIn("occasions").map((f) => { const d = nextDate(f, events); return <li key={f.key}><Link href={`/${f.section}/${f.key}`} style={{ ...activityVars(f.theme), background: "var(--bg)", color: "var(--ink)" }} className="group relative flex min-h-48 flex-col justify-end overflow-hidden rounded-[24px] p-5"><Motif name={f.motifs[0]!} className="absolute right-3 top-3 w-28 transition-transform duration-300 group-hover:scale-110" /><h2 className="relative text-3xl font-extrabold">{f.name}</h2><p>{d ? formatDate(d.startsOn) : f.invite ? "Wishes and invitations" : "Any day"}</p></Link></li>; })}</ul></div>;
}
