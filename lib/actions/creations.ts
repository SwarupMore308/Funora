"use server";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/types";
import { findByKey } from "@/lib/catalog";
import { cleanContent, cleanDesign, cleanSettings, publicSlug, publishProblems, splitSecrets, titleFor } from "@/lib/content";
import { allow } from "@/lib/ratelimit";
import { getUser, serviceClient, userClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SIGNED_OUT = "Sign in to save your work.";
const friendly = (m: string) => m.includes("creation_limit_reached") ? "You have reached 200 creations. Delete some old ones to make room." : m.includes("account_suspended") ? "This account is suspended and cannot save or publish." : "That could not be saved. Try again in a moment.";
export interface DraftInput { id?: string | null; activityKey: string; content: unknown; design: unknown; settings: unknown }

export async function saveDraft(input: DraftInput): Promise<ActionResult<{ id: string }>> {
  const user = await getUser();
  if (!user) return { ok: false, error: SIGNED_OUT };
  const a = await findByKey(input.activityKey);
  if (!a?.enabled) return { ok: false, error: "This activity is not available right now." };
  const content = cleanContent(a.engine, a.mode, input.content);
  const row = { title: titleFor(a, content), content, design: cleanDesign(input.design), settings: cleanSettings(input.settings) };
  const db = await userClient();
  if (input.id) {
    if (!UUID.test(input.id)) return { ok: false, error: "Not found." };
    const { data, error } = await db.from("creations").update(row).eq("id", input.id).eq("activity_key", a.key).select("id").maybeSingle();
    if (error || !data) return { ok: false, error: error ? friendly(error.message) : "This creation no longer exists." };
    return { ok: true, data: { id: data.id } };
  }
  const { data, error } = await db.from("creations").insert({ owner_id: user.id, activity_key: a.key, ...row }).select("id").single();
  if (error) return { ok: false, error: friendly(error.message) };
  await serviceClient().rpc("track_event", { p_event: "creation_saved", p_activity_key: a.key, p_creation_id: data.id });
  return { ok: true, data: { id: data.id } };
}

export async function publishCreation(id: string): Promise<ActionResult<{ slug: string }> & { problems?: Record<string, string> }> {
  const user = await getUser();
  if (!user) return { ok: false, error: SIGNED_OUT };
  if (!UUID.test(id)) return { ok: false, error: "Not found." };
  if (!(await allow("publish", 30, 3600, user.id))) return { ok: false, error: "You have published a lot in the last hour. Take a short break and try again." };
  const db = await userClient();
  const { data: c } = await db.from("creations").select("*").eq("id", id).maybeSingle();
  const a = c && (await findByKey(c.activity_key));
  if (!c || !a) return { ok: false, error: "This creation no longer exists." };
  if (!a.enabled) return { ok: false, error: "This activity is not available right now." };
  const content = cleanContent(a.engine, a.mode, c.content), settings = cleanSettings(c.settings);
  const problems = publishProblems(a.engine, a.mode, content);
  if (Object.keys(problems).length) return { ok: false, error: Object.values(problems)[0], problems };
  const split = splitSecrets(a.engine, a.mode, content);
  const { data: slug, error } = await db.rpc("publish_creation", {
    p_creation_id: id, p_slug: publicSlug(c.title, a.name), p_snapshot: { content: split.content, design: cleanDesign(c.design), settings: { language: settings.language } },
    p_answers: split.secrets, p_visibility: settings.visibility, p_expires_at: settings.expiresInDays ? new Date(Date.now() + settings.expiresInDays * 864e5).toISOString() : null,
  });
  if (error) return { ok: false, error: friendly(error.message) };
  await serviceClient().rpc("track_event", { p_event: "publish", p_activity_key: a.key, p_creation_id: id });
  revalidatePath("/dashboard", "layout");
  return { ok: true, data: { slug: slug as string } };
}

export async function unpublishCreation(id: string): Promise<ActionResult> {
  if (!(await getUser()) || !UUID.test(id)) return { ok: false, error: SIGNED_OUT };
  const { error } = await (await userClient()).rpc("unpublish_creation", { p_creation_id: id });
  revalidatePath("/dashboard", "layout");
  return error ? { ok: false, error: "That could not be unpublished. Try again." } : { ok: true };
}

export async function duplicateCreation(id: string): Promise<ActionResult<{ id: string }>> {
  const user = await getUser();
  if (!user || !UUID.test(id)) return { ok: false, error: SIGNED_OUT };
  const db = await userClient();
  const { data: c } = await db.from("creations").select("activity_key,title,content,design,settings").eq("id", id).maybeSingle();
  if (!c) return { ok: false, error: "This creation no longer exists." };
  const { data, error } = await db.from("creations").insert({ ...c, owner_id: user.id, title: `${c.title.slice(0, 112)} (copy)` }).select("id").single();
  revalidatePath("/dashboard", "layout");
  return error ? { ok: false, error: friendly(error.message) } : { ok: true, data: { id: data.id } };
}

export async function deleteCreation(id: string): Promise<ActionResult> {
  const user = await getUser();
  if (!user || !UUID.test(id)) return { ok: false, error: SIGNED_OUT };
  const db = await userClient();
  const { data: assets } = await db.from("creation_assets").select("id,path").eq("creation_id", id);
  const { data: gone, error } = await db.from("creations").delete().eq("id", id).select("id");
  if (error || !gone?.length) return { ok: false, error: "That could not be deleted. Try again." };
  if (assets?.length) {
    // A duplicate may still use the same photos, so only remove the ones nothing refers to.
    const { data: rest } = await db.from("creations").select("content,design");
    const used = JSON.stringify(rest ?? []);
    const free = assets.filter((x) => !used.includes(x.id));
    if (free.length) {
      await db.storage.from("creation-assets").remove(free.map((x) => x.path));
      await db.from("creation_assets").delete().in("id", free.map((x) => x.id));
    }
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function toggleFavorite(activityKey: string, on: boolean): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Sign in to keep favourites." };
  const db = await userClient();
  const { error } = on ? await db.from("favorites").upsert({ user_id: user.id, activity_key: activityKey }) : await db.from("favorites").delete().eq("user_id", user.id).eq("activity_key", activityKey);
  revalidatePath("/dashboard/favorites");
  return error ? { ok: false, error: "That did not save. Try again." } : { ok: true };
}
export async function isFavorite(activityKey: string): Promise<boolean> {
  if (!(await getUser())) return false;
  const { data } = await (await userClient()).from("favorites").select("activity_key").eq("activity_key", activityKey).maybeSingle();
  return !!data;
}

export async function setResponseStatus(id: string, status: "visible" | "hidden"): Promise<ActionResult> {
  if (!UUID.test(id) || !["visible", "hidden"].includes(status)) return { ok: false };
  const { data, error } = await (await userClient()).from("creation_responses").update({ status }).eq("id", id).select("id");
  revalidatePath("/dashboard/responses");
  return error || !data?.length ? { ok: false, error: "That did not save. Try again." } : { ok: true };
}
export async function answerResponse(id: string, reply: string): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false };
  const text = reply.trim().slice(0, 1000);
  const { data, error } = await (await userClient()).from("creation_responses").update({ owner_reply: text || null, ...(text ? { status: "visible" } : {}) }).eq("id", id).select("id");
  revalidatePath("/dashboard/responses");
  return error || !data?.length ? { ok: false, error: "That did not save. Try again." } : { ok: true };
}
export async function deleteResponse(id: string): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false };
  const { data, error } = await (await userClient()).from("creation_responses").delete().eq("id", id).select("id");
  revalidatePath("/dashboard/responses");
  return error || !data?.length ? { ok: false, error: "That could not be deleted. Try again." } : { ok: true };
}
