import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabase } from "@/lib/env";
import { allow } from "@/lib/ratelimit";
import { getUser, userClient } from "@/lib/supabase/server";

/** Checks the file's own bytes: a browser-supplied type or name proves nothing. */
function sniff(b: Uint8Array): { mime: string; ext: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { mime: "image/png", ext: "png" };
  const tag = String.fromCharCode(...b.slice(0, 4), ...b.slice(8, 12));
  return tag === "RIFFWEBP" ? { mime: "image/webp", ext: "webp" } : null;
}
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  // Session cookies are SameSite=Lax; this also refuses cross-site form posts outright.
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return fail("Not allowed.", 403);
  const user = hasSupabase ? await getUser() : null;
  if (!user) return fail("Sign in to add photos.", 401);
  if (!(await allow("upload", 60, 600, user.id))) return fail("Too many uploads at once. Wait a few minutes.", 429);
  const kind = req.nextUrl.searchParams.get("kind") === "avatar" ? "avatar" : "asset";
  const limit = kind === "avatar" ? 524288 : 2097152;
  if (Number(req.headers.get("content-length") ?? 0) > limit) return fail("That photo is too large.", 413);
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.length || bytes.length > limit) return fail("That photo is too large.", 413);
  const type = sniff(bytes);
  if (!type) return fail("Use a JPG, PNG or WebP photo.", 415);
  const db = await userClient();
  const id = randomUUID(), path = `${user.id}/${id}.${type.ext}`;
  const { error } = await db.storage.from(kind === "avatar" ? "avatars" : "creation-assets").upload(path, bytes, { contentType: type.mime, cacheControl: "3600" });
  if (error) return fail("The photo could not be uploaded. You may have reached the 300 photo limit.", 400);
  if (kind === "avatar") {
    const { data: old } = await db.from("profiles").select("avatar_path").eq("id", user.id).maybeSingle();
    await db.from("profiles").update({ avatar_path: path }).eq("id", user.id);
    if (old?.avatar_path) await db.storage.from("avatars").remove([old.avatar_path]);
    return NextResponse.json({ path });
  }
  const creation = req.nextUrl.searchParams.get("creation");
  const { error: rowError } = await db.from("creation_assets").insert({ id, owner_id: user.id, creation_id: creation && /^[0-9a-f-]{36}$/.test(creation) ? creation : null, path, mime_type: type.mime, size_bytes: bytes.length });
  if (rowError) { await db.storage.from("creation-assets").remove([path]); return fail("The photo could not be saved.", 400); }
  return NextResponse.json({ ref: `asset:${id}` });
}
