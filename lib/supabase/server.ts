import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";

/** Acts as the signed-in visitor. Every query goes through Row Level Security. */
export async function userClient() {
  const jar = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* Server Components cannot set cookies; proxy.ts refreshes them. */ }
      },
    },
  });
}

/** Anonymous client for cached public reads. No cookies, so pages stay static. */
export const anonClient = () => createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });

/** Bypasses Row Level Security. Only for server code that has already checked the request. */
export function serviceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set. See README, step 2.");
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const getUser = cache(async () => {
  if (!hasSupabase) return null;
  const { data } = await (await userClient()).auth.getUser();
  return data.user;
});
export async function requireUser(next = "/dashboard") {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
export const isAdmin = cache(async () => {
  if (!(await getUser())) return false;
  const { data } = await (await userClient()).rpc("is_admin");
  return data === true;
});
