import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DashShell } from "@/components/dashboard/shell";
import { isAdmin, requireUser } from "@/lib/supabase/server";
/** Never prerendered, whatever the environment looks like at build time. */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Admin", template: "%s | Funora admin" }, robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireUser("/admin");
  if (!(await isAdmin())) notFound();
  return <DashShell title="Admin" name="Administrator" extra={["/dashboard", "My dashboard"]} links={[["/admin", "Overview"], ["/admin/activities", "Activities"], ["/admin/templates", "Templates and themes"], ["/admin/festivals", "Festivals"], ["/admin/users", "Users"], ["/admin/reports", "Reports"]]}>{children}</DashShell>;
}
