import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";

/** Keeps the session fresh on signed-in areas only, so public pages stay cacheable and cheap. */
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  if (!hasSupabase) return res;
  const db = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await db.auth.getUser();
  const path = req.nextUrl.pathname;
  if (!data.user && /^\/(dashboard|admin|preview)(\/|$)/.test(path)) {
    const to = req.nextUrl.clone();
    to.pathname = "/login"; to.search = `?next=${encodeURIComponent(path + req.nextUrl.search)}`;
    return NextResponse.redirect(to);
  }
  return res;
}
export const config = { matcher: ["/dashboard/:path*", "/admin/:path*", "/create/:path*", "/preview/:path*"] };
