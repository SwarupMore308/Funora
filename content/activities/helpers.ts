import type { Activity, CategoryKey, Content, EngineKey, Faq, ListItem, Question, QuestionType } from "@/types";

export const items = (rows: Record<string, string>[]): ListItem[] => rows.map((r, i) => ({ id: `i${i + 1}`, ...r }) as ListItem);
export const texts = (rows: string[], key = "text") => items(rows.map((t) => ({ [key]: t })));

/** [prompt, options, index of the creator's answer] */
export const choices = (rows: [string, string[], number?][]): Question[] => rows.map(([prompt, opts, ans], i) => ({
  id: `q${i + 1}`, type: "choice" as QuestionType, prompt, options: opts.map((text, j) => ({ id: `o${j + 1}`, text })), ...(ans === undefined ? {} : { answer: `o${ans + 1}` }),
}));
/** Personality questions: option n leads to result n. */
export const persona = (rows: [string, string[]][]): Question[] => rows.map(([prompt, opts], i) => ({
  id: `q${i + 1}`, type: "choice" as QuestionType, prompt, options: opts.map((text, j) => ({ id: `o${j + 1}`, text, result: `i${j + 1}` })),
}));

type Row = {
  key: string; slug?: string; name: string; tagline: string; intro: string; goodFor: [string, string, string]; mode: string; motifs: string[]; theme: string;
  tags: string[]; defaults: Content; faqs: [string, string][]; engine?: EngineKey;
} & Partial<Pick<Activity, "layout" | "effect" | "featured" | "trending" | "alsoIn" | "themes">>;

export const define = (category: CategoryKey, engine: EngineKey, addedOn: string, rows: Row[]): Activity[] =>
  rows.map((r) => ({ ...r, slug: r.slug ?? r.key, engine: r.engine ?? engine, category, addedOn, faqs: r.faqs.map(([q, a]): Faq => ({ q, a })) }));
