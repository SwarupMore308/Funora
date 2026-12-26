"use server";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/types";
import { getActivity, getCelebration } from "@/content/registry";
import { CATALOG_TAG, themeTokens } from "@/lib/catalog";
import { cleanContent, designSchema } from "@/lib/content";
import { getUser, isAdmin, userClient } from "@/lib/supabase/server";
import { FONTS } from "@/content/themes";

const DENIED = { ok: false, error: "Only administrators can do this." };
/** Checked here for a clear message; the database checks again through its own policies. */
const admin = async () => ((await isAdmin()) ? await userClient() : null);
const done = (error: { message: string } | null, path: string): ActionResult => { if (error) { console.error(error.message); return { ok: false, error: error.message.includes("duplicate") ? "That already exists." : "That did not save." }; } updateTag(CATALOG_TAG); revalidatePath(path); return { ok: true }; };
const opt = (max: number) => z.string().trim().max(max).transform((v) => v || null);

export async function setActivityFlag(key: string, flag: "is_enabled" | "is_featured" | "is_trending" | "is_indexable", on: boolean): Promise<ActionResult> {
  const db = await admin(); if (!db) return DENIED;
  if (!["is_enabled", "is_featured", "is_trending", "is_indexable"].includes(flag)) return { ok: false };
  return done((await db.from("activities").update({ [flag]: on }).eq("key", key)).error, "/admin/activities");
}
const seo = z.object({ slug: z.string().trim().regex(/^([a-z0-9-]{2,80})?$/, "Use lowercase letters, numbers and hyphens.").transform((v) => v || null), seoTitle: opt(120), seoDescription: opt(320), body: opt(8000), ogImage: z.string().trim().regex(/^(https:\/\/\S+)?$/, "The image address must start with https://").transform((v) => v || null), faqs: z.string().max(12000) });
export async function saveActivitySeo(key: string, raw: Record<string, string>): Promise<ActionResult> {
  const db = await admin(); if (!db) return DENIED;
  const v = seo.safeParse(raw);
  if (!v.success) return { ok: false, error: v.error.issues[0]?.message };
  // FAQ text: a "Q:" line followed by its answer, blank line between entries.
  const faqs = v.data.faqs.trim() ? v.data.faqs.split(/\n(?=Q:)/).map((b) => { const [q, ...a] = b.trim().split("\n"); return { q: q!.replace(/^Q:\s*/, "").slice(0, 200), a: a.join("\n").replace(/^A:\s*/, "").trim().slice(0, 1000) }; }) : null;
  if (faqs?.some((f) => !f.q || !f.a)) return { ok: false, error: "Each FAQ needs a line starting with Q: and an answer under it." };
  if (v.data.slug) { const a = getActivity(key); if (a?.celebration) return { ok: false, error: "Festival and occasion addresses are fixed." }; }
  return done((await db.from("activities").update({ slug_override: v.data.slug, seo_title: v.data.seoTitle, seo_description: v.data.seoDescription, body_override: v.data.body, og_image_url: v.data.ogImage, faqs_override: faqs }).eq("key", key)).error, "/admin/activities");
}
export async function saveCategory(key: string, raw: { name: string; description: string; enabled: boolean; order: number }): Promise<ActionResult> {
  const db = await admin(); if (!db) return DENIED;
  const name = raw.name.trim().slice(0, 40); if (!name) return { ok: false, error: "A category needs a name." };
  return done((await db.from("categories").update({ name, description: raw.description.trim().slice(0, 300), is_enabled: raw.enabled, sort_order: Math.trunc(raw.order) || 0 }).eq("key", key)).error, "/admin/activities");
}

export async function saveTheme(raw: { key: string; name: string; tokens: unknown }): Promise<ActionResult> {
  const db = await admin(); if (!db) return DENIED;
  const t = themeTokens.safeParse(raw.tokens), name = raw.name.trim().slice(0, 60);
  if (!/^[a-z0-9-]{2,60}$/.test(raw.key) || !name) return { ok: false, error: "Give the theme a name." };
  if (!t.success || !FONTS.some((f) => f.key === t.data.font)) return { ok: false, error: "Check the colours and lettering." };
  return done((await db.from("themes").insert({ key: raw.key, name, tokens: t.data, sort_order: 100 })).error, "/admin/templates");
}
export async function setThemeEnabled(key: string, on: boolean): Promise<ActionResult> { const db = await admin(); if (!db) return DENIED; return done((await db.from("themes").update({ is_enabled: on }).eq("key", key)).error, "/admin/templates"); }
export async function deleteTheme(key: string): Promise<ActionResult> { const db = await admin(); if (!db) return DENIED; return done((await db.from("themes").delete().eq("key", key).eq("is_builtin", false)).error, "/admin/templates"); }

/** Turns one of the administrator's own creations into a template for everyone. */
export async function templateFromCreation(creationId: string, name: string): Promise<ActionResult> {
  const db = await admin(); if (!db) return DENIED;
  if (!/^[0-9a-f-]{36}$/.test(creationId) || !name.trim()) return { ok: false, error: "Choose a creation and give the template a name." };
  const { data: c } = await db.from("creations").select("activity_key,content,design").eq("id", creationId).maybeSingle();
  const a = c && getActivity(c.activity_key);
  if (!c || !a) return { ok: false, error: "That creation was not found among yours." };
  // Personal photos stay out of shared templates.
  const strip = (v: unknown): unknown => typeof v === "string" ? (v.startsWith("asset:") ? "" : v) : Array.isArray(v) ? v.map(strip).filter((x) => x !== "") : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, strip(x)])) : v;
  const design = designSchema.parse({ ...c.design, bgImage: null });
  return done((await db.from("activity_templates").insert({ activity_key: a.key, name: name.trim().slice(0, 80), content: cleanContent(a.engine, a.mode, strip(c.content)), design })).error, "/admin/templates");
}
export async function setTemplateEnabled(id: string, on: boolean): Promise<ActionResult> { const db = await admin(); if (!db) return DENIED; return done((await db.from("activity_templates").update({ is_enabled: on }).eq("id", id)).error, "/admin/templates"); }
export async function deleteTemplate(id: string): Promise<ActionResult> { const db = await admin(); if (!db) return DENIED; return done((await db.from("activity_templates").delete().eq("id", id)).error, "/admin/templates"); }

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export async function saveFestivalDate(raw: { festival: string; startsOn: string; endsOn: string; region: string; approximate: boolean; note: string }): Promise<ActionResult> {
  const db = await admin(); if (!db) return DENIED;
  if (!getCelebration(raw.festival) || !date.safeParse(raw.startsOn).success || (raw.endsOn && !date.safeParse(raw.endsOn).success)) return { ok: false, error: "Choose a festival and a start date." };
  if (raw.endsOn && raw.endsOn < raw.startsOn) return { ok: false, error: "The end date is before the start date." };
  return done((await db.from("festival_events").upsert({ festival_key: raw.festival, starts_on: raw.startsOn, ends_on: raw.endsOn || null, region: raw.region.trim().slice(0, 40).toLowerCase() || "all", is_approximate: raw.approximate, note: raw.note.trim().slice(0, 300) }, { onConflict: "festival_key,starts_on,region" })).error, "/admin/festivals");
}
export async function deleteFestivalDate(id: string): Promise<ActionResult> { const db = await admin(); if (!db) return DENIED; return done((await db.from("festival_events").delete().eq("id", id)).error, "/admin/festivals"); }
export async function saveFestivalMessage(raw: { festival: string; language: string; message: string; reviewed: boolean }): Promise<ActionResult> {
  const db = await admin(); if (!db) return DENIED;
  if (!getCelebration(raw.festival) || !["en", "hi", "mr"].includes(raw.language) || !raw.message.trim()) return { ok: false, error: "Write a message and choose a festival." };
  return done((await db.from("festival_templates").insert({ festival_key: raw.festival, language: raw.language, message: raw.message.trim().slice(0, 600), is_reviewed: raw.reviewed })).error, "/admin/festivals");
}
export async function setMessageReviewed(id: string, on: boolean): Promise<ActionResult> { const db = await admin(); if (!db) return DENIED; return done((await db.from("festival_templates").update({ is_reviewed: on }).eq("id", id)).error, "/admin/festivals"); }
export async function deleteFestivalMessage(id: string): Promise<ActionResult> { const db = await admin(); if (!db) return DENIED; return done((await db.from("festival_templates").delete().eq("id", id)).error, "/admin/festivals"); }

export async function setSuspended(userId: string, on: boolean): Promise<ActionResult> { const db = await admin(); if (!db) return DENIED; const { error } = await db.rpc("set_user_suspended", { p_user_id: userId, p_suspended: on }); revalidatePath("/admin/users"); return error ? { ok: false, error: error.message.includes("self") ? "You cannot suspend yourself." : "That did not save." } : { ok: true }; }
export async function setAdmin(userId: string, on: boolean): Promise<ActionResult> { const db = await admin(); if (!db) return DENIED; const { error } = await db.rpc("set_user_admin", { p_user_id: userId, p_admin: on }); revalidatePath("/admin/users"); return error ? { ok: false, error: error.message.includes("self") ? "You cannot change your own role." : "That did not save." } : { ok: true }; }

export async function resolveReport(id: string, publicationId: string | null, action: "block" | "dismiss" | "restore"): Promise<ActionResult> {
  const db = await admin(); if (!db) return DENIED;
  const user = await getUser();
  if (publicationId && action !== "dismiss") { const { error } = await db.rpc("moderate_publication", { p_publication_id: publicationId, p_status: action === "block" ? "blocked" : "ok" }); if (error) return { ok: false, error: "The page could not be updated." }; }
  const { error } = await db.from("reports").update({ status: action === "block" ? "actioned" : "dismissed", resolved_by: user!.id }).eq("id", id);
  revalidatePath("/admin/reports"); return error ? { ok: false, error: "That did not save." } : { ok: true };
}
export async function handleContact(id: string, on: boolean): Promise<ActionResult> { const db = await admin(); if (!db) return DENIED; const { error } = await db.from("contact_messages").update({ is_handled: on }).eq("id", id); revalidatePath("/admin/reports"); return error ? { ok: false, error: "That did not save." } : { ok: true }; }
