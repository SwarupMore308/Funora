"use client";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import type { Activity, Content, Design, Lang, Question } from "@/types";
import { lookVars, type Look } from "@/lib/look";
import { scoreQuiz } from "@/lib/content";
import { EMPTY_PUBLIC, LiveProvider, dict, type Live, type PublicData, type SubmitInput, type SubmitResult } from "./context";
import { Effect, MusicButton, Pattern, Stickers, mediaUrl } from "./parts";

const engines = {
  greeting: dynamic(() => import("./greeting")), quiz: dynamic(() => import("./quiz")), game: dynamic(() => import("./game")),
  studio: dynamic(() => import("./studio")), board: dynamic(() => import("./board")),
};
export interface EngineProps { content: Content; design: Design; look: Look }
export interface CreationViewProps {
  activity: Live["activity"]; content: Content; design: Design; look: Look; lang?: Lang; mode: Live["mode"]; today: string;
  data?: PublicData; onSubmit?: (input: SubmitInput) => Promise<SubmitResult>; footer?: React.ReactNode; className?: string;
}

/** Shows any creation, in the editor, in a demo or on its public page. */
export function CreationView({ activity, content, design, look, lang = "en", mode, today, data, onSubmit, footer, className = "" }: CreationViewProps) {
  const [live, setLive] = useState<PublicData | null>(null);
  const current = live ?? data ?? EMPTY_PUBLIC;
  const Engine = engines[activity.engine as Activity["engine"]];
  const value = useMemo<Live>(() => ({
    mode, activity, lang, t: dict(lang), today, data: current,
    submit: async (input) => {
      if (onSubmit) {
        const r = await onSubmit(input);
        if (r.data) setLive(r.data);
        return r;
      }
      // Previews and demos behave like the real page but nothing leaves the browser.
      if (input.kind === "quiz") {
        const questions = (content.questions ?? []) as Question[];
        const answers = Object.fromEntries(questions.filter((q) => q.answer).map((q) => [q.id, q.answer!]));
        const r = scoreQuiz(questions, answers, input.answers ?? {});
        return { ok: true, score: r.score, max: r.max, correct: r.correct, answers: content.showAnswers ? answers : undefined };
      }
      if (input.kind === "vote") setLive({ ...current, tally: Object.fromEntries(Object.entries(input.choices ?? {}).map(([q, os]) => [q, Object.fromEntries(os.map((o) => [o, 1]))])) });
      return { ok: true };
    },
  }), [mode, activity, lang, today, current, onSubmit, content]);
  return (
    <LiveProvider value={value}>
      <div className={`creation ${className}`} style={lookVars(look)} lang={lang}>
        {look.bgImage ? <><img src={mediaUrl(look.bgImage)} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" /><div className="absolute inset-0 -z-10 bg-[var(--bg)] opacity-55" /></> : <Pattern name={look.pattern} />}
        <Stickers items={design.stickers} />
        <Effect name={design.effect} />
        <MusicButton name={design.music} />
        <div className="relative z-[4] flex w-full flex-1 flex-col"><Engine content={content} design={design} look={look} /></div>
        {footer}
      </div>
    </LiveProvider>
  );
}
