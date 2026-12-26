import type { Metadata } from "next";
import { DashShell } from "@/components/dashboard/shell";
import { isAdmin, requireUser, userClient } from "@/lib/supabase/server";
/** Never prerendered, whatever the environment looks like at build time. */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Dashboard", template: "%s | Funora" }, robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [{ data: p }, admin] = await Promise.all([(await userClient()).from("profiles").select("display_name,is_suspended").eq("id", user.id).maybeSingle(), isAdmin()]);
  return <DashShell title="Dashboard" name={p?.display_name} extra={admin ? ["/admin", "Admin area"] : undefined} links={[["/dashboard", "Overview"], ["/dashboard/creations", "My creations"], ["/dashboard/responses", "Responses"], ["/dashboard/favorites", "Favourites"], ["/dashboard/profile", "Profile"], ["/dashboard/settings", "Settings"]]}>{p?.is_suspended && <p role="alert" className="mb-6 rounded-2xl bg-pink-soft p-4 font-bold">This account is suspended. Your pages are offline and you cannot publish. Contact us if you think this is a mistake.</p>}{children}</DashShell>;
}
