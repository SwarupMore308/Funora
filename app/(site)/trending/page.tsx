import { Tile } from "@/components/activity/tile";
import { Breadcrumbs } from "@/components/seo/jsonld";
import { listed } from "@/lib/catalog";
import { meta } from "@/lib/seo";
export const revalidate = 3600;
export const metadata = meta({ title: "Trending greetings, quizzes and games", description: "What people are making on Funora right now: friendship quizzes, birthday pages, couple questions, party games and more.", path: "/trending" });
export default async function Trending() {
  const all = await listed(), hot = all.filter((a) => a.trending), picks = all.filter((a) => a.featured && !a.trending);
  return <div className="shell"><Breadcrumbs items={[["Home", "/"], ["Trending", "/trending"]]} /><h1 className="text-[clamp(2.3rem,5.6vw,3.8rem)] font-extrabold">Trending right now</h1><p className="mt-2 max-w-xl text-lg text-muted">Chosen by our editors from what people are making and sharing.</p><div className="mt-8 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{hot.map((a) => <Tile key={a.key} a={a} tall h="h2" />)}</div>{picks.length > 0 && <section className="mt-16"><h2 className="mb-6 text-3xl">Editors&apos; picks</h2><div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{picks.map((a) => <Tile key={a.key} a={a} />)}</div></section>}</div>;
}
