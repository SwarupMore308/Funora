import "server-only";
import { unstable_cache } from "next/cache";
import { z } from "zod";
import type { Activity, CategoryKey, Celebration, Design, Faq, Theme } from "@/types";
import { ALL_ACTIVITIES, LISTED, celebrationActivities } from "@/content/registry";
import { CATEGORIES, type Category } from "@/content/categories";
import { THEMES } from "@/content/themes";
import { hasSupabase } from "@/lib/env";
import { anonClient } from "@/lib/supabase/server";
import { SEED_EVENTS, type EventRow } from "@/lib/dates";
import { faqsFor } from "@/content/how";

export const CATALOG_TAG = "catalog";

interface ActivityRow { key: string; is_enabled: boolean; is_featured: boolean; is_trending: boolean; is_indexable: boolean; slug_override: string | null; seo_title: string | null; seo_description: string | null; body_override: string | null; faqs_override: unknown; og_image_url: string | null }
interface TemplateRow { id: string; activity_key: string; name: string; content: unknown; design: unknown }
interface Raw {
  activities: ActivityRow[]; categories: { key: string; name: string; description: string; sort_order: number; is_enabled: boolean }[];
  themes: { key: string; name: string; tokens: unknown; is_enabled: boolean; is_builtin: boolean }[]; templates: TemplateRow[]; events: EventRow[]; messages: { festival_key: string; language: string; message: string }[];
}

/** One cached read for everything an administrator can change. Refreshed on edit, or hourly. */
const loadRaw = unstable_cache(async (): Promise<Raw> => {
  const db = anonClient();
  const [a, c, t, tpl, e, m] = await Promise.all([
    db.from("activities").select("key,is_enabled,is_featured,is_trending,is_indexable,slug_override,seo_title,seo_description,body_override,faqs_override,og_image_url"),
    db.from("categories").select("key,name,description,sort_order,is_enabled"),
    db.from("themes").select("key,name,tokens,is_enabled,is_builtin").order("sort_order"),
    db.from("activity_templates").select("id,activity_key,name,content,design").eq("is_enabled", true).order("sort_order"),
    db.from("festival_events").select("festival_key,starts_on,ends_on,region,is_approximate,note").order("starts_on", { ascending: false }).limit(1000),
    db.from("festival_templates").select("festival_key,language,message").eq("is_reviewed", true),
  ]);
  const error = a.error ?? c.error ?? t.error ?? tpl.error ?? e.error ?? m.error;
  if (error) throw new Error(error.message);
  return { activities: a.data ?? [], categories: c.data ?? [], themes: t.data ?? [], templates: tpl.data ?? [], events: e.data ?? [], messages: m.data ?? [] };
}, ["catalog-v1"], { tags: [CATALOG_TAG], revalidate: 3600 });

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const themeTokens = z.object({
  palette: z.object({ bg: hex, bg2: hex, surface: hex, ink: hex, soft: hex, a: hex, b: hex, c: hex }),
  font: z.string().max(40), pattern: z.string().max(40), frame: z.string().max(40), effect: z.string().max(40),
});
const faqSchema = z.array(z.object({ q: z.string().min(1).max(200), a: z.string().min(1).max(1000) })).max(12);

export interface CatalogActivity extends Activity { enabled: boolean; indexable: boolean; override: { title: string | null; description: string | null }; seoTitle: string; seoDescription: string; body: string | null; allFaqs: Faq[]; ogImage: string | null; canonicalSlug: string }
export interface Catalog {
  activities: CatalogActivity[]; categories: Category[]; themes: Theme[]; templates: { id: string; activityKey: string; name: string; content: unknown; design: Partial<Design> }[];
  events: EventRow[]; messages: { festival: string; language: string; message: string }[];
}

const colon = (name: string) => (name.endsWith("?") ? name : `${name}:`);
const seoTitleFor = (a: Activity) => ({
  greetings: `${a.name}: make one online and share the link`,
  quizzes: `${colon(a.name)} make your own and share the link`,
  games: `${colon(a.name)} play online or add your own`,
  "creative-studio": `${a.name}: free, online, no app needed`,
  social: `${colon(a.name)} create yours and share one link`,
  festivals: a.name, occasions: a.name,
})[a.category];

export async function getCatalog(): Promise<Catalog> {
  let raw: Raw | null = null;
  if (hasSupabase) {
    // The registry in code is complete by itself, so public pages keep working if the database is unreachable.
    try { raw = await loadRaw(); } catch (e) { console.error("Using the built-in catalogue:", (e as Error).message); }
  }
  const rows = new Map(raw?.activities.map((r) => [r.key, r]));
  const activities = ALL_ACTIVITIES.map((a): CatalogActivity => {
    const r = rows.get(a.key);
    const faqs = faqSchema.safeParse(r?.faqs_override);
    return { ...a, slug: r?.slug_override ?? a.slug, canonicalSlug: a.slug, enabled: r?.is_enabled ?? true, featured: r ? r.is_featured : a.featured, trending: r ? r.is_trending : a.trending, indexable: r?.is_indexable ?? (!a.celebration || a.key.endsWith("-greeting")), override: { title: r?.seo_title || null, description: r?.seo_description || null },
      seoTitle: r?.seo_title || seoTitleFor(a), seoDescription: r?.seo_description || `${a.tagline}. ${a.intro}`.slice(0, 157).replace(/\s+\S*$/, "") + "…", body: r?.body_override || null, allFaqs: faqs.success && faqs.data.length ? faqs.data : faqsFor(a), ogImage: r?.og_image_url ?? null };
  });
  const cats = new Map(raw?.categories.map((c) => [c.key, c]));
  const categories = CATEGORIES.filter((c) => cats.get(c.key)?.is_enabled ?? true).map((c) => ({ ...c, name: cats.get(c.key)?.name || c.name, description: cats.get(c.key)?.description || c.description }))
    .sort((a, b) => (cats.get(a.key)?.sort_order ?? 0) - (cats.get(b.key)?.sort_order ?? 0));
  const off = new Set(raw?.themes.filter((t) => !t.is_enabled).map((t) => t.key));
  const extra = (raw?.themes ?? []).filter((t) => !t.is_builtin && t.is_enabled).flatMap((t): Theme[] => { const p = themeTokens.safeParse(t.tokens); return p.success ? [{ key: t.key, name: t.name, ...p.data }] : []; });
  return { activities, categories, themes: [...THEMES.filter((t) => !off.has(t.key)), ...extra],
    templates: (raw?.templates ?? []).map((t) => ({ id: t.id, activityKey: t.activity_key, name: t.name, content: t.content, design: (t.design ?? {}) as Partial<Design> })),
    events: raw?.events.length ? raw.events : SEED_EVENTS, messages: (raw?.messages ?? []).map((m) => ({ festival: m.festival_key, language: m.language, message: m.message })) };
}

export const findByKey = async (key: string) => (await getCatalog()).activities.find((a) => a.key === key);
/** Finds a landing page by slug. `moved` means the visitor should be redirected to the current address. */
export async function findBySlug(category: CategoryKey, slug: string): Promise<{ activity: CatalogActivity; moved: boolean } | null> {
  const { activities } = await getCatalog();
  const live = activities.filter((a) => a.enabled && !a.celebration);
  const hit = live.find((a) => a.category === category && a.slug === slug);
  if (hit) return { activity: hit, moved: false };
  const old = live.find((a) => (a.category === category || a.alsoIn?.includes(category)) && (a.canonicalSlug === slug || a.slug === slug));
  return old ? { activity: old, moved: true } : null;
}
export async function listed(filter?: (a: CatalogActivity) => boolean) {
  const keys = new Set(LISTED.map((a) => a.key));
  return (await getCatalog()).activities.filter((a) => a.enabled && keys.has(a.key) && (!filter || filter(a)));
}
export async function formatsFor(c: Celebration) {
  const keys = new Set(celebrationActivities(c).map((a) => a.key));
  return (await getCatalog()).activities.filter((a) => a.enabled && keys.has(a.key));
}
