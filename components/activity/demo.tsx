"use client";
import { useEffect } from "react";
import type { Activity, Content, Design, Theme } from "@/types";
import { CreationView } from "@/components/creation/view";
import { resolveLook } from "@/lib/look";
import { track } from "@/lib/client";
/** The real engine running with sample content. */
export function Demo({ activity, content, design, themes, today, wide = false }: { activity: Pick<Activity, "key" | "name" | "engine" | "mode" | "motifs">; content: Content; design: Design; themes: Theme[]; today: string; wide?: boolean }) {
  useEffect(() => track("activity_view", { key: activity.key }), [activity.key]);
  return <div className={wide ? "overflow-hidden rounded-[26px]" : "mx-auto h-[640px] w-full max-w-[390px] overflow-y-auto rounded-[36px] border-[10px] border-ink bg-white"} tabIndex={wide ? undefined : 0} role={wide ? undefined : "region"} aria-label={wide ? undefined : `Live example: ${activity.name}`}><CreationView activity={activity} content={content} design={design} look={resolveLook(design, themes)} mode="play" today={today} className={wide ? "min-h-[600px]" : "min-h-full"} /></div>;
}
