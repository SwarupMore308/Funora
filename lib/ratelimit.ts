import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { serviceClient } from "@/lib/supabase/server";

const hash = (s: string) => createHash("sha256").update(`${process.env.SUPABASE_SERVICE_ROLE_KEY}:${s}`).digest("hex").slice(0, 32);
export const hashToken = hash;

/** The visitor's address is hashed with a server secret and kept only in the short-lived limiter table. */
export async function visitorKey(): Promise<string> {
  const h = await headers();
  return hash(h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local");
}
export async function allow(action: string, max: number, windowSeconds: number, who?: string): Promise<boolean> {
  const { data, error } = await serviceClient().rpc("hit_rate_limit", { p_key: `${action}:${who ?? (await visitorKey())}`, p_max: max, p_window_seconds: windowSeconds });
  if (error) { console.error("rate limit check failed", error.message); return false; }
  return data === true;
}
