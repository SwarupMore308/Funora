"use server";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import type { ListItem, Question } from "@/types";
import type { SubmitInput, SubmitResult } from "@/components/creation/context";
import { getActivity } from "@/content/registry";
import { resolvePairs } from "@/content/packs";
import { responseKinds } from "@/engines/fields";
import { scoreQuiz } from "@/lib/content";
import { flagText } from "@/lib/moderation";
import { getPublication, getPublicData } from "@/lib/publication";
import { allow, hashToken } from "@/lib/ratelimit";
import { serviceClient } from "@/lib/supabase/server";

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,40}$/);
const input = z.object({
  kind: z.enum(["quiz", "vote", "message", "rsvp", "reply", "challenge"]),
  name: z.string().trim().max(40).default(""), text: z.string().trim().max(6000).default(""), promptId: id.optional(), anonymous: z.boolean().optional(),
  answers: z.record(id, z.string().max(800)).optional(), choices: z.record(id, z.array(id).max(30)).optional(),
  attending: z.enum(["yes", "maybe", "no"]).optional(), guests: z.number().int().min(0).max(20).optional(),
});

async function participantToken(): Promise<string> {
  const jar = await cookies();
  const cur = jar.get("fn_pid")?.value;
  if (cur && /^[0-9a-f-]{36}$/.test(cur)) return cur;
  const fresh = randomUUID();
  jar.set("fn_pid", fresh, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://"), maxAge: 31536000, path: "/" });
  return fresh;
}

/** The only way a visitor's answer gets in. Validates, scores and moderates on the server. */
export async function submitResponse(slug: string, raw: SubmitInput): Promise<SubmitResult> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const v = parsed.data;
  if (!(await allow("respond", 12, 60)) || !(await allow("respond-day", 300, 86400))) return { ok: false, error: "rate" };
  const pub = await getPublication(slug);
  const a = pub && getActivity(pub.activityKey);
  if (!pub || !a || !responseKinds(a.engine, a.mode, pub.content).includes(v.kind)) return { ok: false, error: "failed" };
  const c = pub.content;
  const list = (k: string) => (Array.isArray(c[k]) ? (c[k] as ListItem[]) : []);
  const questions = (Array.isArray(c.questions) ? c.questions : []) as Question[];

  let score: number | null = null, max: number | null = null, correct: Record<string, boolean> | undefined, status = "visible", mode = "append";
  let payload: Record<string, unknown> = {};
  if (v.kind === "quiz") {
    const given = Object.fromEntries(questions.map((q) => [q.id, (v.answers?.[q.id] ?? "").slice(0, 120)]));
    payload = { answers: given };
    if (a.mode !== "personality") { const r = scoreQuiz(questions, pub.secrets.answers ?? {}, given); score = r.score; max = r.max; correct = r.correct; }
    mode = c.retry === true || a.mode === "personality" ? "append" : "once";
  } else if (v.kind === "vote" || v.kind === "challenge") {
    const allowed: Record<string, string[]> = a.mode === "poll" ? Object.fromEntries(questions.map((q) => [q.id, q.options.map((o) => o.id)]))
      : a.mode === "vote" ? Object.fromEntries(list("prompts").map((p) => [p.id, list("people").map((x) => x.id)]))
      : a.mode === "bucket" ? { items: list("items").map((x) => x.id) } : a.mode === "challenge" ? { tasks: list("tasks").map((x) => x.id) }
      : Object.fromEntries(resolvePairs(c.packs as string[], list("pairs")).map((p) => [p.id, ["a", "b"]]));
    const many = c.multi === true || a.mode === "bucket" || a.mode === "challenge";
    const choices: Record<string, string[]> = {};
    for (const [q, opts] of Object.entries(v.choices ?? {})) {
      const ok = [...new Set(opts)].filter((o) => allowed[q]?.includes(o)).slice(0, many ? 30 : 1);
      if (ok.length) choices[q] = ok;
    }
    if (!Object.keys(choices).length) return { ok: false, error: "invalid" };
    payload = { choices, ...(v.text ? { text: v.text.slice(0, 200) } : {}) };
    mode = "replace";
  } else if (v.kind === "rsvp") {
    if (!v.name || !v.attending) return { ok: false, error: "invalid" };
    payload = { attending: v.attending, guests: v.attending === "no" ? 0 : Math.max(1, v.guests ?? 1) };
    mode = "replace";
  } else {
    if (!v.text) return { ok: false, error: "invalid" };
    payload = { text: v.text.slice(0, a.mode === "open" ? 6000 : 600), ...(v.promptId ? { promptId: v.promptId } : {}) };
  }
  // Question boxes always wait for the creator. Elsewhere only flagged or pre-moderated text does.
  const flagged = flagText(`${v.name} ${v.text}`);
  const showsPublicly = v.kind === "message" || v.kind === "challenge" || v.kind === "quiz";
  if (showsPublicly && (flagged || c.approve === true || a.mode === "inbox")) status = "pending";
  if (flagged) payload.flag = flagged;
  const name = v.anonymous || (a.mode === "inbox" && c.anonymous === true && v.anonymous !== false) ? "" : v.name;

  const token = hashToken(`${pub.creationId}:${await participantToken()}`);
  const { error } = await serviceClient().rpc("submit_response", { p_creation_id: pub.creationId, p_token_hash: token, p_kind: v.kind, p_name: name, p_payload: payload, p_score: score, p_max_score: max, p_status: status, p_mode: mode });
  if (error) {
    if (error.message.includes("already_responded")) return { ok: false, error: "already" };
    console.error("submit_response", error.message);
    return { ok: false, error: "failed" };
  }
  await serviceClient().rpc("track_event", { p_event: "response", p_activity_key: pub.activityKey, p_creation_id: pub.creationId });
  return { ok: true, score: score ?? undefined, max: max ?? undefined, correct, answers: v.kind === "quiz" && c.showAnswers === true ? pub.secrets.answers : undefined, pending: status === "pending", data: await getPublicData(pub) };
}

const report = z.object({ reason: z.enum(["harassment", "hate", "sexual", "privacy", "spam", "other"]), details: z.string().trim().max(1000).default("") });
export async function reportPublication(slug: string, raw: { reason: string; details: string }): Promise<{ ok: boolean }> {
  const v = report.safeParse(raw);
  if (!v.success || !(await allow("report", 5, 3600))) return { ok: false };
  const pub = await getPublication(slug);
  if (!pub) return { ok: false };
  const { error } = await serviceClient().from("reports").insert({ publication_id: pub.id, slug, ...v.data });
  return { ok: !error };
}

const contact = z.object({ name: z.string().trim().min(1).max(80), email: z.email().max(200), message: z.string().trim().min(5).max(3000) });
export async function sendContact(raw: { name: string; email: string; message: string }): Promise<{ ok: boolean; error?: string }> {
  const v = contact.safeParse(raw);
  if (!v.success) return { ok: false, error: "Check the form and try again." };
  try {
    if (!(await allow("contact", 4, 3600))) return { ok: false, error: "You have sent a few messages already. Try again in an hour." };
    const { error } = await serviceClient().from("contact_messages").insert(v.data);
    if (error) throw error;
    return { ok: true };
  } catch { return { ok: false, error: "The message could not be sent. Try again in a few minutes." }; }
}
