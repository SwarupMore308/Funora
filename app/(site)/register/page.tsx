import type { Metadata } from "next";
import { AuthShell } from "@/components/forms/auth-shell";
import { Google, RegisterForm } from "@/components/forms/auth-forms";
import { safeNext } from "@/lib/content";
import { GOOGLE_ENABLED } from "@/lib/env";
export const metadata: Metadata = { title: "Create an account", robots: { index: false } };
export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) { const next = safeNext((await searchParams).next); return <AuthShell title="Create your account" text="Free. You need one to publish and to see who replied." motif="gift"><Google next={next} enabled={GOOGLE_ENABLED} /><RegisterForm next={next} /></AuthShell>; }
