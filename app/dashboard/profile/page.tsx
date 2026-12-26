import type { Metadata } from "next";
import { ProfileEditor } from "@/components/dashboard/account-forms";
import { SUPABASE_URL } from "@/lib/env";
import { requireUser, userClient } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Profile" };
export default async function Profile() {
  const user = await requireUser("/dashboard/profile");
  const { data: p } = await (await userClient()).from("profiles").select("*").eq("id", user.id).single();
  return <><h1 className="mb-7 text-4xl font-extrabold">Profile</h1><ProfileEditor key={p.updated_at} avatar={p.avatar_path ? `${SUPABASE_URL}/storage/v1/object/public/avatars/${p.avatar_path}` : null} initial={{ displayName: p.display_name, username: p.username ?? "", language: p.preferred_language, showName: p.privacy?.showName !== false }} /><p className="mt-8 text-muted">Signed in as {user.email}. Member since {new Date(p.created_at).toLocaleDateString("en-IN", { dateStyle: "long" })}.</p></>;
}
