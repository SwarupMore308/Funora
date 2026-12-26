"use client";
import { createContext, useContext } from "react";
import type { Activity, Lang } from "@/types";
import { DICT, type Dict } from "@/lib/i18n";

export type Tally = Record<string, Record<string, number>>;
export interface WallEntry { id: string; name: string; text: string; prompt?: string; reply?: string | null; at: string }
export interface PublicData { tally: Tally; leaderboard: { name: string; score: number; max: number }[]; wall: WallEntry[]; responses: number }
export const EMPTY_PUBLIC: PublicData = { tally: {}, leaderboard: [], wall: [], responses: 0 };

export type ResponseKind = "quiz" | "vote" | "message" | "rsvp" | "reply" | "challenge";
export interface SubmitInput { kind: ResponseKind; name?: string; answers?: Record<string, string>; choices?: Record<string, string[]>; text?: string; promptId?: string; attending?: "yes" | "maybe" | "no"; guests?: number; anonymous?: boolean }
export interface SubmitResult { ok: boolean; error?: "already" | "rate" | "failed" | "invalid"; score?: number; max?: number; correct?: Record<string, boolean>; answers?: Record<string, string>; pending?: boolean; data?: PublicData }

export interface Live {
  /** live: a published page. preview: the editor. play: the demo on an activity page. */
  mode: "live" | "preview" | "play";
  activity: Pick<Activity, "key" | "name" | "engine" | "mode" | "motifs">;
  lang: Lang; t: Dict; today: string; data: PublicData;
  submit: (input: SubmitInput) => Promise<SubmitResult>;
}
const Ctx = createContext<Live | null>(null);
export const LiveProvider = Ctx.Provider;
export const useLive = () => useContext(Ctx)!;
export const dict = (l: Lang) => DICT[l];
