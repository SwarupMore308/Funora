import type { Celebration, CelebrationDate, DateRule } from "@/types";
import { SEED_DATES } from "@/content/festival-dates";

const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
const addDays = (isoDate: string, n: number) => new Date(Date.parse(isoDate) + n * 864e5).toISOString().slice(0, 10);

/** Western (Gregorian) Easter Sunday, by the anonymous computus. */
export function easterSunday(y: number): string {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(y, month, day);
}

export function dateFromRule(rule: DateRule, year: number): string | null {
  if (rule.type === "fixed") return iso(year, rule.month, rule.day);
  if (rule.type === "nth") {
    const first = new Date(Date.UTC(year, rule.month - 1, 1)).getUTCDay();
    return iso(year, rule.month, 1 + ((rule.weekday - first + 7) % 7) + (rule.n - 1) * 7);
  }
  if (rule.type === "easter") return addDays(easterSunday(year), rule.offset);
  if (rule.type === "advent") {
    const xmas = new Date(Date.UTC(year, 11, 25)).getUTCDay();
    return addDays(iso(year, 12, 25), -(xmas === 0 ? 7 : xmas) - 21);
  }
  return null;
}

export interface EventRow { festival_key: string; starts_on: string; ends_on: string | null; region: string; is_approximate: boolean; note: string }
export const SEED_EVENTS: EventRow[] = SEED_DATES.map((d) => ({ festival_key: d.festival, starts_on: d.startsOn, ends_on: d.endsOn ?? null, region: "all", is_approximate: true, note: d.note ?? "" }));

/** Today's date in India, where most of the calendar questions come from. */
export const todayIST = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);

/** Administrator-entered dates win. Rules fill in days that can be calculated exactly. */
export function nextDate(c: Celebration, events: EventRow[], today = todayIST()): CelebrationDate | null {
  const stored = events.filter((e) => e.festival_key === c.key && (e.ends_on ?? e.starts_on) >= today).sort((a, b) => a.starts_on.localeCompare(b.starts_on))[0];
  if (stored) return { startsOn: stored.starts_on, endsOn: stored.ends_on, approximate: stored.is_approximate, note: stored.note };
  const year = Number(today.slice(0, 4));
  for (const y of [year, year + 1]) {
    const d = dateFromRule(c.date, y);
    if (d && d >= today) return { startsOn: d, approximate: false };
  }
  return null;
}
export const formatDate = (d: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...opts }).format(new Date(`${d}T00:00:00Z`));
export const daysUntil = (d: string, today = todayIST()) => Math.round((Date.parse(d) - Date.parse(today)) / 864e5);
