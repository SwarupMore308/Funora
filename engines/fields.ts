import type { EngineKey, FieldDef } from "@/types";

/** The guided form for each engine mode. Editor, validation and publishing all read these definitions. */
const text = (key: string, label: string, max = 80, extra: Partial<FieldDef> = {}): FieldDef => ({ key, label, type: "text", max, ...extra });
const area = (key: string, label: string, max = 600, extra: Partial<FieldDef> = {}): FieldDef => ({ key, label, type: "textarea", max, ...extra });
const toggle = (key: string, label: string, help?: string): FieldDef => ({ key, label, type: "toggle", help });
const select = (key: string, label: string, options: [string, string][]): FieldDef => ({ key, label, type: "select", options: options.map(([value, l]) => ({ value, label: l })) });
const list = (key: string, label: string, itemLabel: string, item: FieldDef[], max: number, min = 1): FieldDef => ({ key, label, type: "list", itemLabel, item, max, min });
const image = (key: string, label: string): FieldDef => ({ key, label, type: "image" });

const to = text("to", "Who is it for?", 40, { placeholder: "Rahul" });
const from = text("from", "From", 40, { placeholder: "Your name" });
const headline = text("headline", "Headline", 80, { required: true });
const message = area("message", "Your message", 900, { required: true });
const reply = toggle("allowReply", "Let them write back", "Replies arrive in your dashboard. Only you can read them.");
const title = text("title", "Title", 80, { required: true });
const intro = area("intro", "Short introduction", 240);
const approve = toggle("approve", "Check messages before they appear", "New messages wait in your dashboard until you approve them.");
const quizCommon: FieldDef[] = [title, intro, text("from", "Your name", 40)];
const level = select("level", "Difficulty", [["mixed", "Mixed"], ["easy", "Easy"], ["medium", "Medium"], ["bold", "Bold"]]);

export const FIELDS: Record<EngineKey, Record<string, FieldDef[]>> = {
  greeting: {
    card: [to, headline, message, from, image("photo", "Photo"), reply],
    letter: [to, text("envelope", "Line on the envelope", 60), headline, message, from, image("photo", "Photo tucked inside"), reply],
    site: [to, headline, message, image("photo", "Main photo"),
      list("sections", "Memories and moments", "Moment", [text("title", "Heading", 60), area("text", "Text", 400), image("photo", "Photo")], 8, 0),
      { key: "photos", label: "Photo gallery", type: "images", max: 8 },
      { key: "countdown", label: "Count down to", type: "date", help: "Leave empty for no countdown." },
      area("closing", "Closing line", 200), from, reply],
    proposal: [to, headline, message, image("photo", "Photo"), text("question", "The question", 100, { required: true }),
      text("yes", "Yes button", 30, { required: true }), text("later", "Need-time button", 30, { required: true }), text("no", "No button", 30, { required: true }),
      area("yesMessage", "What they see after yes", 240), from],
    invite: [headline, text("hosts", "Hosted by", 80), message, { key: "date", label: "Date", type: "date", required: true }, { key: "time", label: "Time", type: "time" },
      area("venue", "Venue", 200, { required: true }), { key: "mapUrl", label: "Map link", type: "url", help: "A Google Maps or similar link starting with https://" },
      image("photo", "Photo"), toggle("rsvp", "Collect replies", "Guests tap whether they are coming and how many."), toggle("showCountdown", "Show a countdown")],
  },
  quiz: {
    scored: [...quizCommon, { key: "questions", label: "Questions", type: "questions", questionMode: "scored", max: 25, min: 1 },
      toggle("showAnswers", "Show the right answers at the end"), toggle("leaderboard", "Show a leaderboard"), toggle("retry", "Allow more than one try"),
      text("high", "Message for a top score", 120), text("low", "Message for a low score", 120)],
    match: [...quizCommon, { key: "questions", label: "Questions", type: "questions", questionMode: "match", max: 25, min: 1, help: "Pick your own answer to each one. Your match percentage is how often they choose the same." },
      toggle("showAnswers", "Show your answers at the end"), toggle("leaderboard", "Show everyone's match"), text("high", "Message for a high match", 120), text("low", "Message for a low match", 120)],
    personality: [...quizCommon, list("results", "Results", "Result", [text("title", "Result name", 60, { required: true }), area("text", "Description", 300)], 8, 2),
      { key: "questions", label: "Questions", type: "questions", questionMode: "personality", max: 20, min: 1, help: "Connect each option to a result. The result picked most often wins." }],
    vote: [...quizCommon, list("people", "Who is in the running?", "Person", [text("name", "Name", 40, { required: true })], 12, 2),
      list("prompts", "Who is most likely to…", "Prompt", [text("text", "Prompt", 120, { required: true })], 25)],
    open: [...quizCommon, list("prompts", "Questions", "Question", [text("text", "Question", 160, { required: true })], 25)],
  },
  game: {
    deck: [title, intro, { key: "packs", label: "Content packs", type: "packs", packs: "deck" }, level, list("prompts", "Your own cards", "Card", [area("text", "Card text", 200, { required: true })], 60, 0),
      select("timer", "Timer per card", [["0", "No timer"], ["10", "10 seconds"], ["20", "20 seconds"], ["30", "30 seconds"]])],
    choice: [title, intro, { key: "packs", label: "Content packs", type: "packs", packs: "choice" }, list("pairs", "Your own choices", "Choice", [text("a", "Option one", 100, { required: true }), text("b", "Option two", 100, { required: true })], 40, 0)],
    guess: [title, intro, { key: "packs", label: "Content packs", type: "packs", packs: "guess" }, list("clues", "Your own clues", "Clue", [text("clue", "Clue", 120, { required: true }), text("answer", "Answer", 80, { required: true }), text("hint", "Hint", 80)], 40, 0)],
    bingo: [title, intro, text("free", "Free square", 30), list("cells", "Squares", "Square", [text("text", "Text", 60, { required: true })], 24, 24)],
    wheel: [title, intro, list("slices", "Wheel slices", "Slice", [text("text", "Text", 90, { required: true })], 12, 3)],
  },
  studio: {
    chat: [text("name", "Contact name", 40, { required: true }), text("status", "Status line", 40), image("photo", "Contact photo"),
      list("messages", "Messages", "Message", [select("side", "Sent by", [["them", "Them"], ["me", "Me"]]), area("text", "Text", 300, { required: true }), text("time", "Time", 10)], 40)],
    collage: [{ key: "photos", label: "Photos", type: "images", max: 9 }, text("caption", "Caption", 80), text("date", "Small line", 60),
      select("style", "Arrangement", [["grid", "Grid"], ["polaroid", "Polaroids"], ["strip", "Photo booth strip"], ["feature", "One big, rest small"]])],
    award: [text("award", "Award title", 70, { required: true }), text("name", "Presented to", 60, { required: true }), area("reason", "For", 240), text("from", "Presented by", 60), text("date", "Date", 40),
      select("style", "Style", [["certificate", "Certificate"], ["ribbon", "Rosette"], ["trophy", "Trophy"]])],
    nameart: [text("name", "Name", 20, { required: true }), text("line", "Small line", 60), select("style", "Style", [["blocks", "Colour blocks"], ["kites", "On kites"], ["garland", "Garland"], ["outline", "Outline"]])],
    lines: [text("name", "Who is it about?", 40, { required: true }), { key: "line", label: "The line", type: "generator", packs: "lines", max: 240, required: true }, text("from", "From", 40), image("photo", "Photo")],
    book: [title, text("subtitle", "Subtitle", 100), image("photo", "Cover photo"),
      list("pages", "Pages", "Page", [text("date", "When", 40), text("title", "Heading", 60, { required: true }), area("text", "Text", 500), image("photo", "Photo")], 24),
      select("style", "Style", [["scrapbook", "Scrapbook"], ["timeline", "Timeline"], ["book", "Page by page"]])],
    story: [text("a", "First person", 30, { required: true }), text("b", "Second person", 30, { required: true }), text("where", "Where you met", 60, { required: true }), text("when", "When", 40),
      text("first", "A first impression", 100), text("habit", "A habit one of you has", 100), text("joke", "Something you always laugh about", 100), text("dream", "A plan you share", 100),
      select("style", "Told as", [["romcom", "Romantic comedy"], ["fairytale", "Fairy tale"], ["news", "Breaking news"]]), image("photo", "Photo")],
    wrapped: [title, text("a", "Friend one", 30, { required: true }), text("b", "Friend two", 30, { required: true }), text("year", "Year or period", 20),
      list("stats", "Your numbers", "Number", [text("value", "Number", 16, { required: true }), text("label", "What it counts", 80, { required: true })], 8), text("song", "Song of the year", 60), area("best", "Best moment", 240), area("closing", "Last slide", 160), image("photo", "Photo")],
    letters: [title, intro, list("letters", "Letters", "Letter", [text("label", "Open when…", 60, { required: true }), area("text", "Letter", 1200, { required: true }), image("photo", "Photo"), { key: "unlockOn", label: "Keep sealed until", type: "date" }], 16), from],
    quote: [area("quote", "Quote", 280, { required: true }), text("author", "By", 60)],
    photocard: [image("photo", "Photo"), headline, area("message", "Message", 240), from],
  },
  board: {
    inbox: [title, intro, list("prompts", "Questions to ask", "Question", [text("text", "Question", 160, { required: true })], 8), toggle("anonymous", "Let people stay anonymous"), toggle("showWall", "Show answered messages on the page", "Only messages you approve or answer are shown.")],
    poll: [title, intro, { key: "questions", label: "Questions", type: "questions", questionMode: "poll", max: 10, min: 1 }, toggle("multi", "Allow more than one choice"), toggle("showResults", "Show results after voting")],
    wall: [title, intro, image("photo", "Photo"), approve],
    bucket: [title, intro, list("items", "The list", "Idea", [text("text", "Idea", 120, { required: true })], 30), toggle("suggest", "Let people suggest ideas")],
    admirer: [to, headline, message, list("clues", "Clues", "Clue", [text("text", "Clue", 140, { required: true })], 6, 0), toggle("allowGuess", "Let them guess who you are")],
    challenge: [title, intro, list("tasks", "Tasks", "Task", [text("text", "Task", 140, { required: true })], 21), approve],
  },
};

export const getFields = (engine: EngineKey, mode: string): FieldDef[] => FIELDS[engine][mode] ?? [];

/** Modes that make sense as a single downloadable picture. */
export const EXPORTABLE = new Set(["greeting:card", "greeting:invite", "studio:chat", "studio:collage", "studio:award", "studio:nameart", "studio:lines", "studio:quote", "studio:photocard", "game:bingo"]);

/** Layout choices per mode. The first is the default. */
export const LAYOUTS: Record<string, { value: string; label: string }[]> = {
  "greeting:card": [{ value: "classic", label: "Classic" }, { value: "photo", label: "Photo first" }, { value: "postcard", label: "Postcard" }, { value: "bold", label: "Big type" }],
  "greeting:invite": [{ value: "classic", label: "Classic" }, { value: "photo", label: "Photo first" }, { value: "bold", label: "Big type" }],
  "studio:photocard": [{ value: "classic", label: "Below photo" }, { value: "overlay", label: "Over photo" }],
  "studio:quote": [{ value: "classic", label: "Centred" }, { value: "left", label: "Left aligned" }],
};

/** Response kinds a published page accepts. */
export function responseKinds(engine: EngineKey, mode: string, content: Record<string, unknown>): string[] {
  const key = `${engine}:${mode}`;
  if (key === "greeting:invite") return content.rsvp ? ["rsvp"] : [];
  if (key === "greeting:proposal") return ["reply"];
  if (engine === "greeting") return content.allowReply ? ["reply"] : [];
  if (key === "quiz:scored" || key === "quiz:match" || key === "quiz:personality") return ["quiz"];
  if (key === "quiz:vote" || key === "game:choice" || key === "board:poll") return ["vote"];
  if (key === "quiz:open") return ["message"];
  if (key === "board:inbox" || key === "board:wall") return ["message"];
  if (key === "board:bucket") return content.suggest ? ["vote", "message"] : ["vote"];
  if (key === "board:admirer") return content.allowGuess ? ["reply"] : [];
  if (key === "board:challenge") return ["challenge"];
  return [];
}
