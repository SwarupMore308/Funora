import type { Activity, CategoryKey, Celebration, Content, Faq, Question } from "@/types";
import { greetings } from "./activities/greetings";
import { quizzes } from "./activities/quizzes";
import { games } from "./activities/games";
import { studio } from "./activities/studio";
import { social } from "./activities/social";
import { FESTIVALS } from "./festivals";
import { OCCASIONS } from "./occasions";

/** Activities with a landing page of their own. To add one, add an entry in content/activities. */
export const LISTED: Activity[] = [...greetings, ...quizzes, ...games, ...studio, ...social];
export const CELEBRATIONS: Celebration[] = [...FESTIVALS, ...OCCASIONS];

/** Every festival and occasion gets the same set of formats, built from its own wording, motifs and theme. */
export function celebrationActivities(c: Celebration): Activity[] {
  const base = { category: c.section, celebration: c.key, motifs: c.motifs, theme: c.theme, effect: c.effect, addedOn: "2026-12-24", faqs: [] as Faq[], tags: [c.name.toLowerCase()], intro: c.about, goodFor: [] as string[] };
  const reflective = c.tone === "reflective";
  const text = c.messages[0]!;
  const out: Activity[] = [
    { ...base, key: `${c.key}-greeting`, slug: `${c.key}-greeting`, name: `${c.name} greeting page`, tagline: "Your words, their name, one link", engine: "greeting", mode: "card", defaults: { to: "", headline: c.greeting, message: text, from: "", photo: "", allowReply: true } },
    { ...base, key: `${c.key}-letter`, slug: `${c.key}-letter`, name: `${c.name} letter`, tagline: "Arrives sealed, opens with a tap", engine: "greeting", mode: "letter", effect: reflective ? "none" : c.effect, defaults: { to: "", envelope: reflective ? "For a quiet moment" : "Open me on the day", headline: c.greeting, message: c.messages[1] ?? text, from: "", photo: "", allowReply: true } },
    { ...base, key: `${c.key}-photo-card`, slug: `${c.key}-photo-card`, name: `${c.name} photo card`, tagline: "A picture to download and post", engine: "studio", mode: "photocard", defaults: { photo: "", headline: c.greeting, message: c.messages[2] ?? text, from: "" } },
  ];
  if (c.invite) out.push({ ...base, key: `${c.key}-invitation`, slug: `${c.key}-invitation`, name: `${c.name} invitation`, tagline: "Venue, map and RSVP in one place", engine: "greeting", mode: "invite",
    defaults: { headline: `You are invited: ${c.name.toLowerCase()}`, hosts: "", message: "It would mean a lot to have you there.", date: "", time: "", venue: "", mapUrl: "", photo: "", rsvp: true, showCountdown: true } });
  if (c.quiz && !reflective) {
    const questions: Question[] = c.quiz.map(([prompt, opts, ans], i) => ({ id: `q${i + 1}`, type: "choice", prompt, options: opts.map((t, j) => ({ id: `o${j + 1}`, text: t })), answer: `o${ans + 1}` }));
    out.push({ ...base, key: `${c.key}-quiz`, slug: `${c.key}-quiz`, name: `${c.name} quiz`, tagline: "How much do they know about the day?", engine: "quiz", mode: "scored",
      defaults: { title: `The ${c.name} quiz`, intro: "A few questions about the day we are celebrating.", from: "", questions, showAnswers: true, leaderboard: true, retry: true, high: "You could teach this.", low: "Now you know a little more than before." } as Content });
  }
  return out;
}

export const ALL_ACTIVITIES: Activity[] = [...LISTED, ...CELEBRATIONS.flatMap(celebrationActivities)];
const byKey = new Map(ALL_ACTIVITIES.map((a) => [a.key, a]));
export const getActivity = (key: string): Activity | undefined => byKey.get(key);
export const getCelebration = (key: string): Celebration | undefined => CELEBRATIONS.find((c) => c.key === key);
export const listedIn = (category: CategoryKey): Activity[] => LISTED.filter((a) => a.category === category || a.alsoIn?.includes(category));
export const celebrationsIn = (section: "festivals" | "occasions"): Celebration[] => CELEBRATIONS.filter((c) => c.section === section || c.alsoIn === section);
export const activityPath = (a: Pick<Activity, "category" | "slug" | "celebration">): string => (a.celebration ? `/${a.category}/${a.celebration}` : `/${a.category}/${a.slug}`);
export const isReflective = (a: Activity) => (a.celebration ? getCelebration(a.celebration)?.tone === "reflective" : false);

export function related(a: Activity, n = 4): Activity[] {
  const score = (b: Activity) => b.tags.filter((t) => a.tags.includes(t)).length * 2 + (b.category === a.category ? 1 : 0) + (b.mode === a.mode ? 0.5 : 0);
  return LISTED.filter((b) => b.key !== a.key).map((b) => [b, score(b)] as const).sort((x, y) => y[1] - x[1]).slice(0, n).map(([b]) => b);
}
