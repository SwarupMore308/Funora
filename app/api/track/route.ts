import { NextResponse } from "next/server";
import { z } from "zod";
import { getActivity } from "@/content/registry";
import { hasSupabase } from "@/lib/env";
import { getPublication } from "@/lib/publication";
import { allow } from "@/lib/ratelimit";
import { serviceClient } from "@/lib/supabase/server";

const body = z.object({ event: z.enum(["activity_view", "creation_start", "share", "link_visit", "quiz_play"]), key: z.string().max(90).optional(), slug: z.string().max(90).optional() });
/** Adds one to a daily counter. Stores no address, cookie or device detail. */
export async function POST(req: Request) {
  const done = new NextResponse(null, { status: 204 });
  if (!hasSupabase) return done;
  try {
    const v = body.parse(JSON.parse((await req.text()).slice(0, 500)));
    if (!(await allow("track", 120, 600))) return done;
    const pub = v.slug ? await getPublication(v.slug) : null;
    const key = pub?.activityKey ?? v.key;
    if (key && getActivity(key)) await serviceClient().rpc("track_event", { p_event: v.event, p_activity_key: key, p_creation_id: pub?.creationId ?? null });
  } catch { /* Counting must never break a page. */ }
  return done;
}
