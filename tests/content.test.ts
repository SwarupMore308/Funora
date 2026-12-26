import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALL_ACTIVITIES, CELEBRATIONS, LISTED, activityPath, celebrationActivities } from "@/content/registry";
import { MOTIFS } from "@/components/art/motifs";
import { FONTS, REFLECTIVE_EFFECTS, THEMES } from "@/content/themes";
import { SEED_DATES } from "@/content/festival-dates";
import { howFor } from "@/content/how";
import { getFields } from "@/engines/fields";
import { cleanContent, defaultDesign, personalityResult, publicSlug, publishProblems, safeNext, scoreQuiz, slugify, splitSecrets, unsealLetters } from "@/lib/content";
import { contrast } from "@/lib/look";
import { dateFromRule, easterSunday, nextDate, SEED_EVENTS } from "@/lib/dates";
import { flagText } from "@/lib/moderation";
import { DICT } from "@/lib/i18n";
import { buildSeed } from "../scripts/seed";
import type { ListItem, Question } from "@/types";

const dupes = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);
describe("catalogue", () => {
  it("has unique keys and addresses", () => { expect(dupes(ALL_ACTIVITIES.map((a) => a.key))).toEqual([]); expect(dupes(LISTED.map(activityPath))).toEqual([]); expect(dupes(CELEBRATIONS.map((c) => c.key))).toEqual([]); });
  it("has unique, substantial copy on every indexed page", () => {
    expect(dupes(LISTED.map((a) => a.intro))).toEqual([]); expect(dupes(LISTED.map((a) => a.tagline))).toEqual([]);
    for (const a of LISTED) { expect(a.intro.length, a.key).toBeGreaterThan(110); expect(a.faqs.length, a.key).toBeGreaterThan(0); }
    for (const c of CELEBRATIONS) { expect(c.about.length, c.key).toBeGreaterThan(140); expect(c.messages.length, c.key).toBeGreaterThanOrEqual(3); expect(c.customs.length, c.key).toBeGreaterThanOrEqual(4); if (c.section === "festivals") expect(c.regional?.length, c.key).toBeGreaterThan(0); }
  });
  it.each(ALL_ACTIVITIES.map((a) => [a.key, a] as const))("%s is complete and its defaults survive cleaning", (_, a) => {
    expect(howFor(a), "instructions").toHaveLength(3);
    expect(THEMES.some((t) => t.key === a.theme)).toBe(true);
    for (const m of a.motifs) expect(MOTIFS[m], m).toBeTruthy();
    expect(Object.keys(a.defaults).filter((k) => !getFields(a.engine, a.mode).some((f) => f.key === k)), "unknown default fields").toEqual([]);
    const clean = cleanContent(a.engine, a.mode, a.defaults);
    for (const [k, v] of Object.entries(a.defaults)) expect(clean[k], k).toEqual(v);
    // Only a missing photo or an unfilled invitation may stop the starting content from being published.
    const left = Object.keys(publishProblems(a.engine, a.mode, clean));
    expect(left.filter((k) => !(a.mode === "collage" && k === "photos") && !(a.mode === "invite" && a.celebration && ["date", "venue"].includes(k)))).toEqual([]);
  });
  it("keeps reflective days calm", () => { for (const c of CELEBRATIONS.filter((x) => x.tone === "reflective")) { expect(REFLECTIVE_EFFECTS, c.key).toContain(c.effect); expect(c.greeting).not.toMatch(/^happy/i); expect(celebrationActivities(c).some((a) => a.engine === "quiz" || a.engine === "game")).toBe(false); for (const a of celebrationActivities(c)) expect(REFLECTIVE_EFFECTS).toContain(defaultDesign(a).effect); } });
  it("keeps seed.sql in step with the registry", () => expect(readFileSync("supabase/seed.sql", "utf8")).toBe(buildSeed()));
  it("translates every visitor-facing phrase", () => { for (const l of ["hi", "mr"] as const) { expect(Object.keys(DICT[l]).sort()).toEqual(Object.keys(DICT.en).sort()); for (const v of Object.values(DICT[l])) expect(v).toMatch(/[\u0900-\u097F]/); } });
});
describe("themes", () => { it.each(THEMES.map((t) => [t.name, t] as const))("%s has readable text", (_, t) => { expect(contrast(t.palette.ink, t.palette.surface)).toBeGreaterThanOrEqual(7); expect(contrast(t.palette.soft, t.palette.surface)).toBeGreaterThanOrEqual(4.5); expect(FONTS.some((f) => f.key === t.font)).toBe(true); }); });

describe("dates", () => {
  it("calculates movable days", () => { expect(easterSunday(2027)).toBe("2027-03-28"); expect(easterSunday(2026)).toBe("2026-04-05"); expect(easterSunday(2025)).toBe("2025-04-20"); expect(dateFromRule({ type: "nth", month: 5, weekday: 0, n: 2 }, 2027)).toBe("2027-05-09"); expect(dateFromRule({ type: "nth", month: 6, weekday: 0, n: 3 }, 2027)).toBe("2027-06-20"); expect(dateFromRule({ type: "advent" }, 2027)).toBe("2027-11-28"); expect(dateFromRule({ type: "advent" }, 2022)).toBe("2022-11-27"); });
  it("has an upcoming date for every festival", () => { for (const c of CELEBRATIONS.filter((x) => x.section === "festivals")) expect(nextDate(c, SEED_EVENTS, "2026-12-26"), c.key).not.toBeNull(); });
  it("marks every seeded date approximate and refers to real festivals", () => { expect(SEED_EVENTS.every((e) => e.is_approximate)).toBe(true); for (const d of SEED_DATES) expect(CELEBRATIONS.some((c) => c.key === d.festival), d.festival).toBe(true); });
  it("lets an administrator's date replace the calculated one", () => { const c = CELEBRATIONS.find((x) => x.key === "christmas")!; expect(nextDate(c, [{ festival_key: "christmas", starts_on: "2027-01-07", ends_on: null, region: "all", is_approximate: false, note: "Orthodox" }], "2026-12-26")?.startsOn).toBe("2027-01-07"); });
});

describe("content handling", () => {
  const q: Question[] = [{ id: "a", type: "choice", prompt: "?", options: [{ id: "1", text: "x" }, { id: "2", text: "y" }], answer: "2" }, { id: "b", type: "text", prompt: "?", options: [], answer: "Bruno|Bruno the dog" }];
  it("scores choices and typed answers, ignoring case and spacing", () => { const key = { a: "2", b: "Bruno|Bruno the dog" }; expect(scoreQuiz(q, key, { a: "2", b: "  bruno   THE dog " })).toMatchObject({ score: 2, max: 2 }); expect(scoreQuiz(q, key, { a: "1", b: "" })).toMatchObject({ score: 0, max: 2 }); });
  it("compares Devanagari answers", () => expect(scoreQuiz([{ id: "x", type: "text", prompt: "", options: [] }], { x: "आंबा" }, { x: " आंबा " }).score).toBe(1));
  it("never leaves an answer in the public copy", () => { const s = splitSecrets("quiz", "scored", { questions: q }); expect(JSON.stringify(s.content)).not.toContain("Bruno"); expect(JSON.stringify(s.content)).not.toContain('"answer"'); expect(s.secrets.answers).toEqual({ a: "2", b: "Bruno|Bruno the dog" }); });
  it("keeps sealed letters on the server until their date", () => { const letters = [{ id: "l1", label: "birthday", text: "SECRET", photo: "", unlockOn: "2027-05-01" }, { id: "l2", label: "now", text: "open", photo: "", unlockOn: "" }] as ListItem[]; const s = splitSecrets("studio", "letters", { letters }); expect(JSON.stringify(s.content)).not.toContain("SECRET"); expect(JSON.stringify(unsealLetters(s.content, s.secrets, "2027-04-30"))).not.toContain("SECRET"); expect((unsealLetters(s.content, s.secrets, "2027-05-01").letters as ListItem[])[0]!.text).toBe("SECRET"); });
  it("drops unknown fields, bad links and oversize input", () => { const c = cleanContent("greeting", "invite", { headline: "x".repeat(500), mapUrl: "javascript:alert(1)", photo: "https://evil.example/x.png", evil: 1, rsvp: "yes" }); expect((c.headline as string).length).toBe(80); expect(c.mapUrl).toBe(""); expect(c.photo).toBe(""); expect(c).not.toHaveProperty("evil"); expect(c.rsvp).toBe(false); });
  it("breaks personality ties by order", () => { const r = [{ id: "r1", title: "A" }, { id: "r2", title: "B" }] as ListItem[]; const p: Question[] = ["1", "2"].map((id) => ({ id, type: "choice", prompt: "", options: [{ id: "o1", text: "", result: "r1" }, { id: "o2", text: "", result: "r2" }] })); expect(personalityResult(p, r, { 1: "o2", 2: "o1" })?.id).toBe("r1"); expect(personalityResult(p, r, { 1: "o2", 2: "o2" })?.id).toBe("r2"); });
  it("makes clean addresses", () => { expect(slugify("Happy birthday, Rahul!")).toBe("happy-birthday-rahul"); expect(publicSlug("राहुल", "Birthday greeting")).toMatch(/^birthday-greeting-[a-z2-9]{7}$/); });
  it("refuses to redirect off the site after sign-in", () => { for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:x", ""]) expect(safeNext(bad)).toBe("/dashboard"); expect(safeNext("/create/x?id=1")).toBe("/create/x?id=1"); });
  it("flags abuse and links but not innocent words", () => { expect(flagText("you are a b1tch")).toBe("abuse"); expect(flagText("see www.spam.example")).toBe("link"); for (const ok of ["Have a classy Scunthorpe weekend", "Assam tea and grapes", "मला तुझी आठवण येते"]) expect(flagText(ok)).toBeNull(); });
});
