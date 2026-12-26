import { NextResponse } from "next/server";
import { getUser, serviceClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";

/** Photos live in a private bucket. This checks access, then hands out a short-lived address. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!hasSupabase || !/^[0-9a-f-]{36}$/.test(id)) return new NextResponse(null, { status: 404 });
  const db = serviceClient();
  // Most requests are for published pages, so try that before looking up a session.
  let { data: path } = await db.rpc("resolve_asset", { p_asset_id: id, p_viewer: null });
  if (!path) { const user = await getUser(); if (user) path = (await db.rpc("resolve_asset", { p_asset_id: id, p_viewer: user.id })).data; }
  if (!path) return new NextResponse(null, { status: 404 });
  const { data } = await db.storage.from("creation-assets").createSignedUrl(path, 3600);
  if (!data) return new NextResponse(null, { status: 404 });
  return NextResponse.redirect(data.signedUrl, { status: 302, headers: { "Cache-Control": "private, max-age=3000" } });
}
