"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/types";
import { abs, GOOGLE_ENABLED, hasSupabase } from "@/lib/env";
import { safeNext } from "@/lib/content";
import { allow } from "@/lib/ratelimit";
import { getUser, serviceClient, userClient } from "@/lib/supabase/server";
import { loginSchema, profileSchema, registerSchema } from "@/lib/forms";

const OFF = "Accounts are not set up on this site yet. Add the Supabase keys described in the README.";
/** Readable by the page header so static pages can show "Dashboard". It grants nothing. */
async function hint(on: boolean) { const jar = await cookies(); if (on) jar.set("fn_auth", "1", { path: "/", maxAge: 31536000, sameSite: "lax" }); else jar.delete("fn_auth"); }

export async function login(raw: unknown, next: string): Promise<ActionResult<{ next: string }>> {
  const v = loginSchema.safeParse(raw);
  if (!v.success) return { ok: false, error: "Enter your email and password." };
  if (!hasSupabase) return { ok: false, error: OFF };
  if (!(await allow("login", 10, 300))) return { ok: false, error: "Too many attempts. Wait five minutes and try again." };
  const { error } = await (await userClient()).auth.signInWithPassword(v.data);
  if (error) return { ok: false, error: error.code === "email_not_confirmed" ? "Confirm your email first. The link is in your inbox." : "That email and password do not match." };
  await hint(true);
  return { ok: true, data: { next: safeNext(next) } };
}

export async function register(raw: unknown, next: string): Promise<ActionResult<{ confirm: boolean; next: string }>> {
  const v = registerSchema.safeParse(raw);
  if (!v.success) return { ok: false, error: v.error.issues[0]?.message ?? "Check the form." };
  if (!hasSupabase) return { ok: false, error: OFF };
  if (!(await allow("register", 6, 3600))) return { ok: false, error: "Too many attempts. Try again in an hour." };
  const { data, error } = await (await userClient()).auth.signUp({ email: v.data.email, password: v.data.password, options: { data: { display_name: v.data.name }, emailRedirectTo: abs(`/auth/callback?next=${encodeURIComponent(safeNext(next))}`) } });
  if (error) return { ok: false, error: error.code === "weak_password" ? "Choose a longer or less common password." : error.code === "user_already_exists" ? "That email may already have an account. Try signing in." : "The account could not be created. Try again in a minute." };
  if (data.session) await hint(true);
  return { ok: true, data: { confirm: !data.session, next: safeNext(next) } };
}

export async function requestReset(email: string): Promise<ActionResult> {
  if (!z.email().safeParse(email).success) return { ok: false, error: "Enter a valid email address." };
  if (!hasSupabase) return { ok: false, error: OFF };
  if (!(await allow("reset", 5, 3600))) return { ok: false, error: "Too many attempts. Try again in an hour." };
  await (await userClient()).auth.resetPasswordForEmail(email, { redirectTo: abs("/auth/callback?next=/reset-password") });
  return { ok: true }; // Same answer whether or not the account exists.
}
export async function setPassword(password: string): Promise<ActionResult> {
  if (password.length < 8) return { ok: false, error: "Use at least 8 characters." };
  if (!(await getUser())) return { ok: false, error: "This reset link has expired. Ask for a new one." };
  const { error } = await (await userClient()).auth.updateUser({ password });
  return error ? { ok: false, error: error.code === "same_password" ? "Choose a password you have not used here before." : "That password was not accepted. Try a longer one." } : { ok: true };
}
export async function googleSignIn(form: FormData) {
  if (!hasSupabase || !GOOGLE_ENABLED) redirect("/login?error=google");
  const { data, error } = await (await userClient()).auth.signInWithOAuth({ provider: "google", options: { redirectTo: abs(`/auth/callback?next=${encodeURIComponent(safeNext(form.get("next")))}`) } });
  redirect(error || !data.url ? "/login?error=google" : data.url);
}
export async function logout() {
  if (hasSupabase) await (await userClient()).auth.signOut();
  await hint(false);
  redirect("/");
}

export async function updateProfile(raw: unknown): Promise<ActionResult> {
  const user = await getUser();
  const v = profileSchema.safeParse(raw);
  if (!user) return { ok: false, error: "Sign in again to continue." };
  if (!v.success) return { ok: false, error: v.error.issues[0]?.message };
  const { error } = await (await userClient()).from("profiles").update({ display_name: v.data.displayName, username: v.data.username || null, preferred_language: v.data.language, privacy: { showName: v.data.showName } }).eq("id", user.id);
  if (error) return { ok: false, error: error.code === "23505" ? "That username is taken." : "Your profile could not be saved. Try again." };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/** Removes stored files first, then the account. Everything else is deleted by the database with it. */
export async function deleteAccount(confirmation: string): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Sign in again to continue." };
  if (confirmation.trim().toLowerCase() !== "delete") return { ok: false, error: "Type DELETE to confirm." };
  const admin = serviceClient();
  const { data: assets } = await admin.from("creation_assets").select("path").eq("owner_id", user.id);
  if (assets?.length) await admin.storage.from("creation-assets").remove(assets.map((a) => a.path));
  const { data: profile } = await admin.from("profiles").select("avatar_path").eq("id", user.id).maybeSingle();
  if (profile?.avatar_path) await admin.storage.from("avatars").remove([profile.avatar_path]);
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { ok: false, error: "The account could not be deleted. Contact us and we will do it for you." };
  await (await userClient()).auth.signOut({ scope: "local" });
  await hint(false);
  return { ok: true };
}
