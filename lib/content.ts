import { z } from "zod";
import type { Activity, Content, ContentValue, Design, FieldDef, ListItem, Question } from "@/types";
import { getFields } from "@/engines/fields";
import { EFFECTS, FONTS, MUSIC } from "@/content/themes";

export const ASSET = /^asset:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ID = /^[a-zA-Z0-9_-]{1,40}$/;
export const newId = () => Math.random().toString(36).slice(2, 10);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, max) : "");
const asset = (v: unknown) => (typeof v === "string" && ASSET.test(v) ? v : "");
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const idOf = (v: unknown, fallback: string) => (typeof v === "string" && ID.test(v) ? v : fallback);

function cleanValue(f: FieldDef, v: unknown): ContentValue {
  switch (f.type) {
    case "toggle": return v === true;
    case "image": return asset(v);
    case "images": return Array.isArray(v) ? v.map(asset).filter(Boolean).slice(0, f.max ?? 9) : [];
    case "select": return f.options?.some((o) => o.value === v) ? (v as string) : (f.options?.[0]?.value ?? "");
    case "date": return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
    case "time": return typeof v === "string" && /^\d{2}:\d{2}$/.test(v) ? v : "";
    case "url": return typeof v === "string" && /^https:\/\/[^\s"'<>]{4,500}$/i.test(v.trim()) ? v.trim() : "";
    case "packs": return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && ID.test(x)).slice(0, 12) : [];
    case "list": return Array.isArray(v) ? v.slice(0, f.max ?? 30).map((row, i) => {
      const r = rec(row);
      const out: ListItem = { id: idOf(r.id, `i${i + 1}`) };
      for (const sub of f.item ?? []) out[sub.key] = cleanValue(sub, r[sub.key]) as string;
      return out;
    }) : [];
    case "questions": return Array.isArray(v) ? v.slice(0, f.max ?? 25).map((row, i): Question => {
      const r = rec(row);
      const type = (["choice", "truefalse", "image", "text"] as const).find((t) => t === r.type) ?? "choice";
      const options = (Array.isArray(r.options) ? r.options : []).slice(0, 6).map((o, j) => {
        const q = rec(o);
        const img = asset(q.image), result = str(q.result, 40);
        return { id: idOf(q.id, `o${j + 1}`), text: str(q.text, 120), ...(img ? { image: img } : {}), ...(result && ID.test(result) ? { result } : {}) };
      });
      const img = asset(r.image), answer = str(r.answer, 300);
      return { id: idOf(r.id, `q${i + 1}`), type, prompt: str(r.prompt, 240), options: type === "text" ? [] : options, ...(img ? { image: img } : {}), ...(answer ? { answer } : {}) };
    }) : [];
    default: return str(v, f.max ?? 200);
  }
}

/** Keeps only known fields, in the right shape and size. Safe to run on anything a browser sends. */
export function cleanContent(engine: Activity["engine"], mode: string, raw: unknown): Content {
  const r = rec(raw);
  return Object.fromEntries(getFields(engine, mode).map((f) => [f.key, cleanValue(f, r[f.key])]));
}

/** Problems that must be fixed before publishing, keyed by field. */
export function publishProblems(engine: Activity["engine"], mode: string, c: Content): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of getFields(engine, mode)) {
    const v = c[f.key];
    if (f.required && typeof v === "string" && !v.trim()) out[f.key] = `Add ${f.label.toLowerCase()}.`;
    if (f.type === "list") {
      const rows = v as ListItem[];
      if (rows.length < (f.min ?? 0)) out[f.key] = `Add at least ${f.min} to ${f.label.toLowerCase()}.`;
      const need = f.item?.filter((s) => s.required) ?? [];
      const bad = rows.findIndex((row) => need.some((s) => !row[s.key]?.trim()));
      if (bad >= 0) out[f.key] = `${f.itemLabel} ${bad + 1} is not finished. Fill it in or remove it.`;
    }
    if (f.type === "questions") {
      const qs = v as Question[];
      if (!qs.length) out[f.key] = "Add at least one question.";
      qs.forEach((q, i) => {
        if (out[f.key]) return;
        const label = `Question ${i + 1}`;
        if (!q.prompt.trim()) out[f.key] = `${label} needs some text.`;
        else if (q.type !== "text" && q.options.length < 2) out[f.key] = `${label} needs at least two options.`;
        else if (q.type !== "text" && q.options.some((o) => !o.text.trim() && !o.image)) out[f.key] = `${label} has an empty option.`;
        else if ((f.questionMode === "scored" || f.questionMode === "match") && !(q.type === "text" ? q.answer?.trim() : q.options.some((o) => o.id === q.answer))) out[f.key] = `${label} needs a right answer. Tap the circle beside it.`;
        else if (f.questionMode === "personality" && q.options.some((o) => !(c.results as ListItem[]).some((r) => r.id === o.result))) out[f.key] = `${label}: link every option to a result.`;
      });
    }
  }
  if (engine === "game" && (mode === "deck" || mode === "choice" || mode === "guess")) {
    const own = (c.prompts ?? c.pairs ?? c.clues) as ListItem[];
    if (!(c.packs as string[]).length && !own.length) out.packs = "Switch on a pack or add cards of your own.";
  }
  if (engine === "studio" && mode === "collage" && !(c.photos as string[]).length) out.photos = "Add at least one photo.";
  return out;
}

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().catch(null);
const key = z.string().regex(/^[a-z0-9-]{1,60}$/);
export const designSchema = z.object({
  theme: key.catch("kite-day"),
  palette: key.nullable().catch(null),
  font: z.enum(FONTS.map((f) => f.key)).nullable().catch(null),
  scale: z.number().min(0.8).max(1.4).catch(1),
  textColor: hex,
  bgColor: hex,
  bgImage: z.string().regex(ASSET).nullable().catch(null),
  layout: key.catch("classic"),
  effect: z.enum(EFFECTS.map((e) => e.value)).catch("none"),
  music: z.enum(MUSIC.map((m) => m.value)).catch("none"),
  stickers: z.array(z.object({ motif: key, pos: z.number().int().min(0).max(8), size: z.number().min(0.5).max(2) })).max(9).catch([]),
});
export const settingsSchema = z.object({
  language: z.enum(["en", "hi", "mr"]).catch("en"),
  visibility: z.enum(["unlisted", "public"]).catch("unlisted"),
  expiresInDays: z.union([z.literal(7), z.literal(30), z.literal(90)]).nullable().catch(null),
});
export const cleanDesign = (raw: unknown): Design => designSchema.parse(rec(raw));
export const cleanSettings = (raw: unknown) => settingsSchema.parse(rec(raw));
export const defaultDesign = (a: Activity): Design => cleanDesign({ theme: a.theme, layout: a.layout ?? "classic", effect: a.effect ?? "none" });

export interface Secrets { answers?: Record<string, string>; sealed?: Record<string, { text: string; photo: string }> }
/**
 * Splits a creation into what visitors may receive and what must stay on the server:
 * quiz answers, and the contents of letters sealed until a date.
 */
export function splitSecrets(engine: Activity["engine"], mode: string, content: Content): { content: Content; secrets: Secrets } {
  const pub: Content = structuredClone(content);
  const secrets: Secrets = {};
  if (engine === "quiz" && Array.isArray(pub.questions)) {
    secrets.answers = {};
    for (const q of pub.questions as Question[]) {
      if (q.answer) secrets.answers[q.id] = q.answer;
      delete q.answer;
    }
  }
  if (engine === "studio" && mode === "letters") {
    secrets.sealed = {};
    for (const l of pub.letters as ListItem[]) {
      if (!l.unlockOn) continue;
      secrets.sealed[l.id] = { text: l.text ?? "", photo: l.photo ?? "" };
      l.text = "";
      l.photo = "";
    }
  }
  return { content: pub, secrets };
}

/** Puts back the letters whose date has arrived. */
export function unsealLetters(content: Content, secrets: Secrets, today: string): Content {
  if (!secrets.sealed || !Array.isArray(content.letters)) return content;
  return { ...content, letters: (content.letters as ListItem[]).map((l) => (l.unlockOn && l.unlockOn <= today && secrets.sealed![l.id] ? { ...l, ...secrets.sealed![l.id]!, unlockOn: "" } : l)) };
}

const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
export function scoreQuiz(questions: Question[], answers: Record<string, string>, given: Record<string, string>) {
  const correct: Record<string, boolean> = {};
  for (const q of questions) {
    const right = answers[q.id], got = given[q.id];
    if (right === undefined) continue;
    correct[q.id] = !!got && (q.type === "text" ? right.split("|").some((r) => norm(r) !== "" && norm(r) === norm(got)) : right === got);
  }
  return { score: Object.values(correct).filter(Boolean).length, max: Object.keys(correct).length, correct };
}

/** The result picked most often; ties go to the one listed first. */
export function personalityResult(questions: Question[], results: ListItem[], given: Record<string, string>): ListItem | undefined {
  const counts = new Map<string, number>();
  for (const q of questions) {
    const r = q.options.find((o) => o.id === given[q.id])?.result;
    if (r) counts.set(r, (counts.get(r) ?? 0) + 1);
  }
  return results.reduce<ListItem | undefined>((best, r) => (!best || (counts.get(r.id) ?? 0) > (counts.get(best.id) ?? 0) ? r : best), undefined);
}

export function slugify(s: string): string {
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/, "");
}
/** e.g. "Happy birthday, Rahul!" -> "happy-birthday-rahul-x82k4p". Never reveals an account id. */
export function publicSlug(title: string, fallback: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(7));
  const tail = [...bytes].map((b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
  return `${slugify(title) || slugify(fallback) || "funora"}-${tail}`;
}
export function titleFor(a: Activity, c: Content): string {
  const t = [c.title, c.headline, c.award, c.name, c.caption, c.quote].find((x) => typeof x === "string" && x.trim()) as string | undefined;
  return (t ?? a.name).slice(0, 120);
}
/** Safe relative path for post-login redirects. */
export const safeNext = (v: unknown, fallback = "/dashboard"): string => (typeof v === "string" && /^\/(?![/\\])[^\s\\]*$/.test(v) ? v : fallback);
