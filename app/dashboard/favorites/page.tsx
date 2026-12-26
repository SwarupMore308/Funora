import type { Metadata } from "next";
import Link from "next/link";
import { Tile } from "@/components/activity/tile";
import { Motif, activityVars } from "@/components/art/art";
import { Empty } from "@/components/ui/ui";
import { getCatalog } from "@/lib/catalog";
import { requireUser, userClient } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Favourites" };
export default async function Favorites() {
  await requireUser("/dashboard/favorites");
  const [{ data }, { activities }] = await Promise.all([(await userClient()).from("favorites").select("activity_key").order("created_at", { ascending: false }), getCatalog()]);
  const list = (data ?? []).flatMap((f) => activities.find((a) => a.key === f.activity_key && a.enabled) ?? []);
  return <><h1 className="text-4xl font-extrabold">Favourites</h1>{list.length ? <div className="mt-7 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">{list.map((a) => <Tile key={a.key} a={a} h="h2" />)}</div> : <div className="mt-6" style={activityVars("kite-day")}><Empty art={<Motif name="heart" />} title="Nothing saved yet"><p>Press Save on any activity and it will wait for you here.</p><Link href="/explore" className="btn btn-primary mt-5">Explore everything</Link></Empty></div>}</>;
}
