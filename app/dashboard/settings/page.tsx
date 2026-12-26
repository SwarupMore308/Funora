import type { Metadata } from "next";
import { DeleteAccount, PasswordForm } from "@/components/dashboard/account-forms";
import { requireUser } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Account settings" };
export default async function Settings() {
  const user = await requireUser("/dashboard/settings");
  return <><h1 className="text-4xl font-extrabold">Account settings</h1><section className="mt-8"><h2 className="mb-3 text-2xl">Password</h2>{user.app_metadata.providers?.includes("email") || user.app_metadata.provider === "email" ? <PasswordForm /> : <><p className="mb-3 text-muted">You sign in with Google. You can also add a password.</p><PasswordForm /></>}</section><section className="mt-12 border-t-2 border-line pt-8"><h2 className="text-2xl">Delete account</h2><p className="mb-4 mt-2 max-w-xl">This removes everything you have made and received, straight away.</p><DeleteAccount /></section></>;
}
