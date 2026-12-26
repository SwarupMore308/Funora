/**
 * First-pass filter for public submissions. A match never rejects outright: the message is held
 * for the creator to review, because word lists always catch some innocent text.
 */
const ABUSE = ["kill yourself", "kys", "go die", "i will find you", "i know where you live", "rape", "slut", "whore", "bitch", "bastard", "faggot", "retard", "nude", "nudes", "fuck", "cunt",
  "chutiya", "madarchod", "bhenchod", "behenchod", "randi", "bhosdike", "gandu", "harami", "zavnya", "चुतिया", "मादरचोद", "भोसडी", "रंडी", "हरामी"];
const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|in|io|xyz|link|ly|me|co)\b)/i;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const RE = new RegExp(`(?<![\\p{L}\\p{M}])(${ABUSE.map(esc).join("|")})(?![\\p{L}\\p{M}])`, "iu");
const deobfuscate = (s: string) => s.normalize("NFKC").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/[@4]/g, "a").replace(/[$5]/g, "s").replace(/[!1]/g, "i").replace(/0/g, "o").replace(/3/g, "e");

export type Flag = "abuse" | "link" | null;
export const flagText = (s: string): Flag => (RE.test(s.normalize("NFKC")) || RE.test(deobfuscate(s)) ? "abuse" : LINK.test(s) ? "link" : null);
