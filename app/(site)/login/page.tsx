import type { Metadata } from "next";
import { AuthShell } from "@/components/forms/auth-shell";
import { Google, LoginForm } from "@/components/forms/auth-forms";
import { safeNext } from "@/lib/content";
import { GOOGLE_ENABLED } from "@/lib/env";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const s = await searchParams, next = safeNext(s.next);
  return <AuthShell title="Welcome back" text="Sign in to your cards, quizzes and replies.">{s.error && <p role="alert" className="mb-5 rounded-xl bg-pink-soft px-4 py-3 font-medium">{s.error === "google" ? "Google sign-in did not work. Try again, or use your email." : "That link has expired or was already used. Sign in, or ask for a new one."}</p>}<Google next={next} enabled={GOOGLE_ENABLED} /><LoginForm next={next} /></AuthShell>;
}
