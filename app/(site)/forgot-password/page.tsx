import type { Metadata } from "next";
import { AuthShell } from "@/components/forms/auth-shell";
import { ForgotForm } from "@/components/forms/auth-forms";
export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };
export default function Forgot() { return <AuthShell title="Forgot your password?" text="Enter your email and we will send a link to choose a new one."><ForgotForm /></AuthShell>; }
