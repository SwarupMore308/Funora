import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/content";
import { SITE_URL } from "@/lib/env";
import { userClient } from "@/lib/supabase/server";

/** Email links that also work when opened on a different device from the one used to sign up. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, token_hash = q.get("token_hash"), type = q.get("type") as EmailOtpType | null;
  if (token_hash && type && ["signup", "email", "recovery", "email_change", "invite", "magiclink"].includes(type)) {
    const { error } = await (await userClient()).auth.verifyOtp({ type, token_hash });
    if (!error) { const res = NextResponse.redirect(new URL(type === "recovery" ? "/reset-password" : safeNext(q.get("next")), SITE_URL)); res.cookies.set("fn_auth", "1", { path: "/", maxAge: 31536000, sameSite: "lax" }); return res; }
  }
  return NextResponse.redirect(new URL("/login?error=link", SITE_URL));
}
