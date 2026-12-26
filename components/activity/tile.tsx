import Link from "next/link";
import { Cover, Motif, activityVars } from "@/components/art/art";
import { activityPath } from "@/content/registry";
import type { Activity } from "@/types";
type A = Pick<Activity, "key" | "name" | "tagline" | "engine" | "motifs" | "theme" | "celebration" | "category" | "slug">;
export const Tile = ({ a, href, tall = false, h = "h3" }: { a: A; href?: string; tall?: boolean; h?: "h2" | "h3" }) => { const H = h; return (
  <Link href={href ?? activityPath(a)} className="group block rounded-[22px]"><span className={`block overflow-hidden rounded-[22px] ${tall ? "aspect-[5/6]" : "aspect-[4/3]"}`}><Cover activity={a} className="h-full w-full transition-transform duration-300 group-hover:scale-[1.045]" /></span><H className="mt-3 text-[1.3rem] group-hover:underline decoration-2 underline-offset-4">{a.name}</H><span className="mt-0.5 block text-muted">{a.tagline}</span></Link>); };
export const Row = ({ a }: { a: A }) => <Link href={activityPath(a)} className="group flex items-center gap-4 rounded-2xl p-2 hover:bg-mist"><span className="grid size-20 shrink-0 place-items-center rounded-2xl" style={{ ...activityVars(a.theme), background: "var(--bg)" }}><Motif name={a.motifs[0]!} className="w-14" /></span><span className="min-w-0"><span className="block font-display text-xl font-bold leading-tight group-hover:underline decoration-2 underline-offset-4">{a.name}</span><span className="block text-muted">{a.tagline}</span></span></Link>;
