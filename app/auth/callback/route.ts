import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/content";
import { SITE_URL } from "@/lib/env";
import { userClient } from "@/lib/supabase/server";

/** Finishes email confirmation, password reset and Google sign-in. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code"), next = safeNext(req.nextUrl.searchParams.get("next"));
  if (code) {
    const { error } = await (await userClient()).auth.exchangeCodeForSession(code);
    if (!error) { const res = NextResponse.redirect(new URL(next, SITE_URL)); res.cookies.set("fn_auth", "1", { path: "/", maxAge: 31536000, sameSite: "lax" }); return res; }
  }
  return NextResponse.redirect(new URL("/login?error=link", SITE_URL));
}
