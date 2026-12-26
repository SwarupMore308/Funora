"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { loginSchema, registerSchema } from "@/lib/forms";
import { googleSignIn, login, register, requestReset, setPassword } from "@/lib/actions/account";
import { sendContact } from "@/lib/actions/respond";

const Err = ({ m }: { m?: string }) => (m ? <p className="err mt-1" role="alert">{m}</p> : null);
export const Google = ({ next, enabled }: { next: string; enabled: boolean }) => enabled ? <><form action={googleSignIn}><input type="hidden" name="next" value={next} /><button className="btn btn-quiet w-full"><svg viewBox="0 0 24 24" className="size-5" aria-hidden="true"><path fill="#4285F4" d="M22.500 12.200c0-.8-.1-1.500-.2-2.200H12v4.300h5.900a5 5 0 0 1-2.200 3.300v2.800h3.600c2.100-2 3.200-4.800 3.200-8.200Z" /><path fill="#34A853" d="M12 23c3 0 5.500-1 7.300-2.600l-3.600-2.800a6.700 6.700 0 0 1-10-3.500H2v2.900A11 11 0 0 0 12 23Z" /><path fill="#FBBC05" d="M5.700 14.100a6.600 6.600 0 0 1 0-4.200V7H2a11 11 0 0 0 0 10l3.700-2.900Z" /><path fill="#EA4335" d="M12 5.400c1.600 0 3.100.6 4.200 1.600l3.200-3.200A11 11 0 0 0 2 7l3.700 2.900A6.600 6.600 0 0 1 12 5.400Z" /></svg>Continue with Google</button></form><p className="my-4 flex items-center gap-3 text-muted before:h-0.5 before:flex-1 before:bg-line after:h-0.5 after:flex-1 after:bg-line">or use email</p></> : null;

export function LoginForm({ next }: { next: string }) {
  const { register: r, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  const [error, setError] = useState(""), router = useRouter();
  return <form noValidate className="grid gap-4" onSubmit={handleSubmit(async (v) => { setError(""); const x = await login(v, next); if (x.ok) { router.replace(x.data!.next); router.refresh(); } else setError(x.error!); })}>
    <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" className="field" aria-invalid={!!errors.email} {...r("email")} /><Err m={errors.email?.message} /></div>
    <div><div className="flex justify-between"><label className="label" htmlFor="password">Password</label><Link className="link" href="/forgot-password">Forgot it?</Link></div><input id="password" type="password" autoComplete="current-password" className="field" aria-invalid={!!errors.password} {...r("password")} /><Err m={errors.password?.message} /></div>
    <Err m={error} /><button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in"}</button><p className="text-center">New here? <Link className="link" href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></p></form>;
}
export function RegisterForm({ next }: { next: string }) {
  const { register: r, handleSubmit, getValues, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });
  const [error, setError] = useState(""), [sent, setSent] = useState(false), router = useRouter();
  if (sent) return <div role="status"><h2 className="text-2xl">Check your email</h2><p className="mt-2">We sent a link to <strong>{getValues("email")}</strong>. Open it to confirm your account. Your draft is waiting in this browser.</p><p className="hint mt-3">Nothing after a few minutes? Look in spam, or go back and check the address.</p></div>;
  return <form noValidate className="grid gap-4" onSubmit={handleSubmit(async (v) => { setError(""); const x = await register(v, next); if (!x.ok) return setError(x.error!); if (x.data!.confirm) setSent(true); else { router.replace(x.data!.next); router.refresh(); } })}>
    <div><label className="label" htmlFor="name">Your name</label><input id="name" autoComplete="name" className="field" aria-invalid={!!errors.name} {...r("name")} /><p className="hint mt-1">Shown on pages you share. You can hide it later.</p><Err m={errors.name?.message} /></div>
    <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" className="field" aria-invalid={!!errors.email} {...r("email")} /><Err m={errors.email?.message} /></div>
    <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" autoComplete="new-password" className="field" aria-invalid={!!errors.password} {...r("password")} /><p className="hint mt-1">At least 8 characters.</p><Err m={errors.password?.message} /></div>
    <Err m={error} /><button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? "Creating your account…" : "Create account"}</button><p className="hint">By creating an account you agree to the <Link className="underline" href="/terms">terms</Link> and <Link className="underline" href="/privacy">privacy policy</Link>.</p><p className="text-center">Already have one? <Link className="link" href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></p></form>;
}
export function ForgotForm() {
  const [email, setEmail] = useState(""), [state, setState] = useState(""), [error, setError] = useState("");
  if (state === "sent") return <p role="status" className="text-lg">If <strong>{email}</strong> has an account, a reset link is on its way. It works for one hour.</p>;
  return <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); setState("busy"); setError(""); const r = await requestReset(email); if (r.ok) setState("sent"); else { setState(""); setError(r.error!); } }}><div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div><Err m={error} /><button className="btn btn-primary" disabled={state === "busy"}>Send reset link</button></form>;
}
export function ResetForm() {
  const [pw, setPw] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), router = useRouter();
  return <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(""); const r = await setPassword(pw); setBusy(false); if (r.ok) router.replace("/dashboard"); else setError(r.error!); }}><div><label className="label" htmlFor="pw">New password</label><input id="pw" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="field" value={pw} onChange={(e) => setPw(e.target.value)} /><p className="hint mt-1">At least 8 characters.</p></div><Err m={error} /><button className="btn btn-primary" disabled={busy}>Save password</button></form>;
}
export function ContactForm() {
  const { register: r, handleSubmit, formState: { isSubmitting } } = useForm<{ name: string; email: string; message: string }>();
  const [error, setError] = useState(""), [done, setDone] = useState(false);
  if (done) return <p role="status" className="rounded-2xl bg-leaf-soft p-5 text-lg">Your message has been sent. We read every one and reply by email when an answer is needed.</p>;
  return <form className="grid gap-4" onSubmit={handleSubmit(async (v) => { setError(""); const x = await sendContact(v); if (x.ok) setDone(true); else setError(x.error!); })}><div><label className="label" htmlFor="cn">Name</label><input id="cn" required maxLength={80} autoComplete="name" className="field" {...r("name")} /></div><div><label className="label" htmlFor="ce">Email</label><input id="ce" type="email" required maxLength={200} autoComplete="email" className="field" {...r("email")} /></div><div><label className="label" htmlFor="cm">Message</label><textarea id="cm" required minLength={5} maxLength={3000} rows={6} className="field" {...r("message")} /></div><Err m={error} /><button className="btn btn-primary justify-self-start" disabled={isSubmitting}>Send message</button></form>;
}
