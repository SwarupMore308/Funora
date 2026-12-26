"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Download, Pencil, Share2 } from "lucide-react";
import type { Activity, Content, Design, Lang, Theme } from "@/types";
import { CreationView } from "@/components/creation/view";
import { resolveLook } from "@/lib/look";
import { titleFor } from "@/lib/content";
import { exportCard } from "@/lib/client";
import { Modal, useToast } from "@/components/ui/ui";
import { SharePanel } from "./share";

export function PreviewShell({ id, activity, content, design, language, themes, today, slug, exportable }: { id: string; activity: Pick<Activity, "key" | "name" | "engine" | "mode" | "motifs">; content: Content; design: Design; language: Lang; themes: Theme[]; today: string; slug: string | null; exportable: boolean }) {
  const ref = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), toast = useToast();
  const title = titleFor(activity as Activity, content);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b-2 border-line bg-white px-3 py-2"><Link href="/dashboard/creations" className="btn btn-quiet btn-sm">Back</Link><h1 className="min-w-0 flex-1 truncate text-lg">Preview: {title}</h1>
        {exportable && <button type="button" className="btn btn-quiet btn-sm" disabled={busy} aria-label="Download PNG" onClick={async () => { setBusy(true); try { await exportCard(ref.current!, slug ?? activity.key, "png"); } catch (e) { toast((e as Error).message, true); } setBusy(false); }}><Download size={17} /><span className="hidden sm:inline">Download</span></button>}
        {slug && <button type="button" className="btn btn-quiet btn-sm" onClick={() => setOpen(true)}><Share2 size={17} />Share</button>}<Link href={`/create/${activity.key}?id=${id}`} className="btn btn-primary btn-sm"><Pencil size={16} />Edit</Link></header>
      <div ref={ref} className="flex flex-1 flex-col"><CreationView activity={activity} content={content} design={design} look={resolveLook(design, themes)} lang={language} mode="preview" today={today} className="flex-1" /></div>
      <Modal open={open} onClose={() => setOpen(false)} title="Share" wide>{slug && <SharePanel slug={slug} title={title} exportRoot={exportable ? () => ref.current : undefined} />}</Modal>
    </div>
  );
}
