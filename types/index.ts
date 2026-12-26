export type CategoryKey = "greetings" | "quizzes" | "games" | "creative-studio" | "social" | "festivals" | "occasions";
export type EngineKey = "greeting" | "quiz" | "game" | "studio" | "board";
export type Lang = "en" | "hi" | "mr";

export type FieldType =
  | "text" | "textarea" | "date" | "time" | "url" | "image" | "images" | "select" | "toggle"
  | "list" | "questions" | "packs" | "generator";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  help?: string;
  placeholder?: string;
  required?: boolean;
  /** Character limit for text, item limit for lists. */
  max?: number;
  min?: number;
  options?: { value: string; label: string }[];
  item?: FieldDef[];
  itemLabel?: string;
  /** "questions" only: what the builder collects. */
  questionMode?: QuizMode | "poll";
  /** "packs" and "generator": which pack family to offer. */
  packs?: string;
}

export type QuizMode = "scored" | "match" | "personality" | "vote" | "open";
export type QuestionType = "choice" | "truefalse" | "image" | "text";
export interface QuestionOption { id: string; text: string; image?: string; result?: string }
export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  image?: string;
  options: QuestionOption[];
  /** Option id, or accepted text answers separated by "|". Stripped before publishing. */
  answer?: string;
}

export type ListItem = { id: string } & Record<string, string>;
export type ContentValue = string | boolean | string[] | ListItem[] | Question[];
export type Content = Record<string, ContentValue>;

export interface Sticker { motif: string; pos: number; size: number }
export interface Design {
  theme: string;
  palette: string | null;
  font: string | null;
  scale: number;
  textColor: string | null;
  bgColor: string | null;
  bgImage: string | null;
  layout: string;
  effect: string;
  music: string;
  stickers: Sticker[];
}
export interface CreationSettings {
  language: Lang;
  visibility: "unlisted" | "public";
  expiresInDays: number | null;
}

export interface Palette { bg: string; bg2: string; surface: string; ink: string; soft: string; a: string; b: string; c: string }
export interface Theme {
  key: string; name: string; palette: Palette; font: string; pattern: string; frame: string; effect: string;
}

export interface Faq { q: string; a: string }
export interface Activity {
  key: string;
  slug: string;
  category: CategoryKey;
  /** Also listed here; that URL redirects to the main one. */
  alsoIn?: CategoryKey[];
  name: string;
  tagline: string;
  intro: string;
  goodFor: string[];
  engine: EngineKey;
  mode: string;
  motifs: string[];
  theme: string;
  themes?: string[];
  tags: string[];
  defaults: Content;
  layout?: string;
  effect?: string;
  faqs: Faq[];
  /** Belongs to a festival or occasion page rather than having a landing page. */
  celebration?: string;
  featured?: boolean;
  trending?: boolean;
  addedOn: string;
}

export type DateRule =
  | { type: "fixed"; month: number; day: number }
  | { type: "nth"; month: number; weekday: number; n: number }
  | { type: "easter"; offset: number }
  | { type: "advent" }
  | { type: "varies" };

export interface CelebrationDate { startsOn: string; endsOn?: string | null; approximate: boolean; note?: string }

export interface Celebration {
  key: string;
  name: string;
  native?: string;
  section: "festivals" | "occasions";
  alsoIn?: "festivals" | "occasions";
  tradition: string;
  /** Reflective days get no confetti, no party games and no "Happy ..." wording. */
  tone: "joyful" | "reflective";
  greeting: string;
  motifs: string[];
  theme: string;
  effect: string;
  date: DateRule;
  about: string;
  customs: string[];
  regional?: { place: string; text: string }[];
  messages: string[];
  native_messages?: { lang: Lang; text: string }[];
  quiz?: [string, string[], number][];
  invite?: boolean;
  faq?: Faq[];
}

/** What a visitor's browser receives. Never contains quiz answers. */
export interface Snapshot { content: Content; design: Design; settings: { language: Lang } }

export interface ActionResult<T = undefined> { ok: boolean; error?: string; data?: T }
