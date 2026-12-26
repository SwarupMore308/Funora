import type { MetadataRoute } from "next";
import { activityPath, CELEBRATIONS } from "@/content/registry";
import { getCatalog, listed } from "@/lib/catalog";
import { abs } from "@/lib/env";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories, activities } = await getCatalog();
  const urls = ["/", "/explore", "/trending", "/about", "/contact", "/privacy", "/terms", ...categories.map((c) => `/${c.key}`), ...(await listed((a) => a.indexable)).map(activityPath),
    ...CELEBRATIONS.filter((c) => { const a = activities.find((x) => x.key === `${c.key}-greeting`); return a?.enabled && a.indexable; }).map((c) => `/${c.section}/${c.key}`)];
  return urls.map((u) => ({ url: abs(u) }));
}
