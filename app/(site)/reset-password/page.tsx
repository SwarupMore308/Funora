import type { Metadata } from "next";
import { AuthShell } from "@/components/forms/auth-shell";
import { ResetForm } from "@/components/forms/auth-forms";
import { requireUser } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };
export default async function Reset() { await requireUser("/reset-password"); return <AuthShell title="Choose a new password"><ResetForm /></AuthShell>; }
