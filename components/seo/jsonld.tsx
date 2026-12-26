import Link from "next/link";
import { abs } from "@/lib/env";
/** "<" is escaped so nothing in the data can close the script tag. */
export const JsonLd = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
export function Breadcrumbs({ items }: { items: [string, string][] }) {
  return <><nav aria-label="Breadcrumb" className="py-4"><ol className="flex flex-wrap gap-x-2 text-[.95rem]">{items.map(([name, href], i) => <li key={href} className="flex gap-2">{i > 0 && <span aria-hidden="true" className="text-muted">/</span>}{i === items.length - 1 ? <span aria-current="page" className="font-bold">{name}</span> : <Link href={href} className="hover:underline">{name}</Link>}</li>)}</ol></nav><JsonLd data={{ "@type": "BreadcrumbList", itemListElement: items.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(href) })) }} /></>;
}
export const Faqs = ({ faqs }: { faqs: { q: string; a: string }[] }) => <div className="divide-y-2 divide-line border-y-2 border-line">{faqs.map((f) => <details key={f.q} className="group py-1"><summary className="flex min-h-14 items-center justify-between gap-4 font-display text-lg font-bold">{f.q}<span aria-hidden="true" className="text-2xl transition-transform group-open:rotate-45">+</span></summary><p className="max-w-[68ch] pb-5">{f.a}</p></details>)}</div>;
