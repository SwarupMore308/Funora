"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CopyPlus, EyeOff, MoreHorizontal, Pencil, Share2, Upload } from "lucide-react";
import { Cover } from "@/components/art/art";
import { getActivity } from "@/content/registry";
import { deleteCreation, duplicateCreation, publishCreation, unpublishCreation } from "@/lib/actions/creations";
import type { CreationRow } from "@/lib/dashboard";
import { SharePanel } from "@/components/sharing/share";
import { ConfirmButton, Modal, useToast } from "@/components/ui/ui";

const STATUS = { draft: ["Draft", "bg-mist"], published: ["Published", "bg-leaf-soft"], unpublished: ["Unpublished", "bg-gold-soft"], expired: ["Expired", "bg-gold-soft"], blocked: ["Taken down by moderators", "bg-pink-soft"] } as const;
export function CreationCard({ c }: { c: CreationRow }) {
  const a = getActivity(c.activityKey)!, router = useRouter(), toast = useToast();
  const [share, setShare] = useState(false), [more, setMore] = useState(false), [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<{ ok: boolean; error?: string }>, done: string) => { setBusy(true); const r = await f(); setBusy(false); setMore(false); toast(r.ok ? done : (r.error ?? "That did not work."), !r.ok); router.refresh(); };
  const [label, tone] = STATUS[c.status];
  return (
    <li className="panel flex gap-4 p-3 sm:p-4"><Link href={`/preview/${c.id}`} className="shrink-0" aria-label={`Preview ${c.title}`}><Cover activity={a} className="aspect-square w-20 rounded-2xl sm:w-28" /></Link>
      <div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-xl"><Link href={`/preview/${c.id}`} className="hover:underline">{c.title}</Link></h3><p className="truncate text-muted">{a.name}</p></div><button type="button" className="grid size-10 shrink-0 place-items-center rounded-xl hover:bg-mist" aria-label={`More actions for ${c.title}`} onClick={() => setMore(true)}><MoreHorizontal /></button></div>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1"><span className={`pill ${tone}`}>{label}</span>{c.hasChanges && c.status === "published" && <span className="text-muted">Has unpublished edits</span>}{c.slug && <><span>{c.visits} {c.visits === 1 ? "visit" : "visits"}</span><Link className="underline" href={`/dashboard/responses?creation=${c.id}`}>{c.responses} {c.responses === 1 ? "response" : "responses"}</Link></>}</p>
        <div className="mt-3 flex flex-wrap gap-2"><Link href={`/create/${c.activityKey}?id=${c.id}`} className="btn btn-quiet btn-sm"><Pencil size={16} />Edit</Link>{c.status === "published" ? <button type="button" className="btn btn-quiet btn-sm" onClick={() => setShare(true)}><Share2 size={16} />Share</button> : c.status !== "blocked" && <button type="button" className="btn btn-quiet btn-sm" disabled={busy} onClick={() => run(() => publishCreation(c.id), "Published.")}><Upload size={16} />Publish</button>}</div></div>
      <Modal open={share} onClose={() => setShare(false)} title={`Share “${c.title}”`} wide>{c.slug && <SharePanel slug={c.slug} title={c.title} />}</Modal>
      <Modal open={more} onClose={() => setMore(false)} title={c.title}><div className="grid gap-2">{c.status === "published" && <><button type="button" className="btn btn-quiet" disabled={busy} onClick={() => run(() => publishCreation(c.id), "Your latest edits are live.")}><Upload size={18} />Publish latest edits</button><button type="button" className="btn btn-quiet" disabled={busy} onClick={() => run(() => unpublishCreation(c.id), "Unpublished. The link no longer opens.")}><EyeOff size={18} />Unpublish</button></>}<button type="button" className="btn btn-quiet" disabled={busy} onClick={() => run(() => duplicateCreation(c.id), "Duplicated.")}><CopyPlus size={18} />Duplicate</button><ConfirmButton className="btn btn-danger" label="Delete" title="Delete this creation?" body="The page, its photos and all its responses will be removed for good. The link will stop working." confirm="Delete it" onConfirm={() => run(() => deleteCreation(c.id), "Deleted.")} /></div></Modal>
    </li>
  );
}
