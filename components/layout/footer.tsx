import Link from "next/link";
import { Logo } from "@/components/art/art";
import type { Category } from "@/content/categories";
export function Footer({ categories }: { categories: Pick<Category, "key" | "name">[] }) {
  const col = (title: string, links: [string, string][]) => <div><h2 className="mb-2 text-lg">{title}</h2><ul className="grid gap-1">{links.map(([h, l]) => <li key={h}><Link href={h} className="inline-block py-1 hover:underline">{l}</Link></li>)}</ul></div>;
  return (
    <footer className="mt-20 bg-ink pb-28 pt-14 text-white sm:pb-12 no-print">
      <div className="shell grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div><p className="flex items-center gap-2 font-display text-3xl font-extrabold"><span className="rounded-xl bg-white p-1.5"><Logo className="h-8 w-7" /></span>funora</p><p className="mt-3 max-w-xs text-[1.1rem]">Create. Share. Play. Connect.</p><p className="mt-2 max-w-xs text-white/85">Greetings, quizzes and games you make yourself and send as a link.</p></div>
        {col("Make", categories.filter((c) => c.key !== "festivals" && c.key !== "occasions").map((c) => [`/${c.key}`, c.name]))}
        {col("Celebrate", [["/festivals", "Festivals"], ["/occasions", "Occasions"], ["/trending", "Trending"], ["/explore", "Explore everything"]])}
        {col("Funora", [["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]])}
      </div>
    </footer>
  );
}
