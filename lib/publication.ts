import "server-only";
import { cache } from "react";
import type { Content, Design, Lang, ListItem } from "@/types";
import { getActivity } from "@/content/registry";
import { cleanContent, cleanDesign, cleanSettings, unsealLetters, type Secrets } from "@/lib/content";
import { serviceClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/dates";
import { responseKinds } from "@/engines/fields";
import type { PublicData, Tally } from "@/components/creation/context";
import { hasSupabase } from "@/lib/env";

export interface Publication { id: string; creationId: string; ownerId: string; activityKey: string; slug: string; title: string; content: Content; design: Design; language: Lang; visibility: string; creator: string | null; secrets: Secrets }

/** The live page behind a link, or null if it is a draft, unpublished, expired, blocked or missing. */
export const getPublication = cache(async (slug: string): Promise<Publication | null> => {
  if (!hasSupabase || !/^[a-z0-9-]{6,90}$/.test(slug)) return null;
  const db = serviceClient();
  const { data: p, error } = await db.rpc("get_live_publication", { p_slug: slug });
  if (error) throw new Error(error.message);
  const a = p && getActivity(p.activity_key);
  if (!a) return null;
  const { data: sec } = await db.from("publication_secrets").select("answers").eq("publication_id", p.id).maybeSingle();
  const secrets = (sec?.answers ?? {}) as Secrets;
  // Snapshots are written by the creator's own session, so they are cleaned again before anyone else sees them.
  const content = cleanContent(a.engine, a.mode, p.snapshot?.content);
  for (const q of (Array.isArray(content.questions) ? content.questions : []) as { answer?: string }[]) delete q.answer;
  return { id: p.id, creationId: p.creation_id, ownerId: p.owner_id, activityKey: p.activity_key, slug: p.slug, title: p.title, content: unsealLetters(content, secrets, todayIST()), design: cleanDesign(p.snapshot?.design), language: cleanSettings(p.snapshot?.settings).language, visibility: p.visibility, creator: p.creator_name ?? null, secrets };
});

/** Results that visitors are allowed to see, according to the creator's settings. */
export async function getPublicData(pub: Publication): Promise<PublicData> {
  const a = getActivity(pub.activityKey)!, c = pub.content, db = serviceClient();
  const kinds = responseKinds(a.engine, a.mode, c);
  const out: PublicData = { tally: {}, leaderboard: [], wall: [], responses: 0 };
  if (kinds.includes("vote") && !(a.mode === "poll" && c.showResults !== true)) {
    const { data } = await db.rpc("response_tally", { p_creation_id: pub.creationId });
    for (const r of (data ?? []) as { question: string; option: string; votes: number }[]) ((out.tally as Tally)[r.question] ??= {})[r.option] = Number(r.votes);
  }
  if (kinds.includes("quiz") && c.leaderboard === true) {
    const { data } = await db.rpc("quiz_leaderboard", { p_creation_id: pub.creationId, p_limit: 20 });
    out.leaderboard = ((data ?? []) as { display_name: string; score: number; max_score: number }[]).map((r) => ({ name: r.display_name, score: r.score, max: r.max_score }));
  }
  const wall = a.engine === "board" && (a.mode === "wall" || a.mode === "challenge" || (a.mode === "inbox" && c.showWall === true));
  if (wall) {
    const { data } = await db.from("creation_responses").select("id,display_name,payload,owner_reply,created_at").eq("creation_id", pub.creationId).eq("status", "visible").in("kind", ["message", "challenge"]).order("created_at", { ascending: false }).limit(60);
    const prompts = Array.isArray(c.prompts) ? (c.prompts as ListItem[]) : [];
    const tasks = Array.isArray(c.tasks) ? c.tasks.length : 0;
    out.wall = (data ?? []).map((r) => {
      const p = r.payload as { text?: string; promptId?: string; choices?: { tasks?: string[] } };
      return { id: r.id, name: r.display_name, text: p.text ?? "", prompt: a.mode === "challenge" ? `${p.choices?.tasks?.length ?? 0}/${tasks}` : prompts.length > 1 || a.mode === "inbox" ? prompts.find((x) => x.id === p.promptId)?.text : undefined, reply: r.owner_reply, at: r.created_at };
    });
  }
  return out;
}
