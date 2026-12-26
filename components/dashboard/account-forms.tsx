"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { deleteAccount, setPassword, updateProfile } from "@/lib/actions/account";
import { profileSchema, type ProfileForm } from "@/lib/forms";
import { upload } from "@/lib/client";
import { LANGS } from "@/lib/i18n";
import { Modal, useToast } from "@/components/ui/ui";

export function ProfileEditor({ initial, avatar }: { initial: ProfileForm; avatar: string | null }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProfileForm>({ resolver: zodResolver(profileSchema), defaultValues: initial });
  const toast = useToast(), router = useRouter(), file = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false);
  return <><div className="flex items-center gap-4"><div className="grid size-24 place-items-center overflow-hidden rounded-[26px] bg-gold font-display text-4xl font-extrabold">{avatar ? <img src={avatar} alt="Your profile photo" className="h-full w-full object-cover" /> : [...initial.displayName][0]?.toUpperCase()}</div><button type="button" className="btn btn-quiet btn-sm" disabled={busy} onClick={() => file.current?.click()}>{busy ? "Uploading…" : "Change photo"}</button><input ref={file} type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setBusy(true); try { await upload(f, { avatar: true }); toast("Photo updated."); router.refresh(); } catch (x) { toast((x as Error).message, true); } setBusy(false); }} /></div>
    <form noValidate className="mt-7 grid max-w-lg gap-5" onSubmit={handleSubmit(async (v) => { const r = await updateProfile(v); toast(r.ok ? "Profile saved." : (r.error ?? "That did not save."), !r.ok); router.refresh(); })}>
      <div><label className="label" htmlFor="dn">Display name</label><input id="dn" className="field" {...register("displayName")} />{errors.displayName && <p className="err mt-1" role="alert">{errors.displayName.message}</p>}</div>
      <div><label className="label" htmlFor="un">Username</label><input id="un" className="field" autoCapitalize="none" {...register("username")} /><p className="hint mt-1">Optional. Letters, numbers and underscores.</p>{errors.username && <p className="err" role="alert">{errors.username.message}</p>}</div>
      <div><label className="label" htmlFor="pl">Preferred language</label><select id="pl" className="field" {...register("language")}>{LANGS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}</select></div>
      <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 size-5 accent-pink" {...register("showName")} /><span><span className="font-bold">Show my name on pages I share</span><span className="hint block">Used in the link preview, for example on WhatsApp.</span></span></label>
      <button className="btn btn-primary justify-self-start" disabled={isSubmitting}>Save profile</button></form></>;
}
export function PasswordForm() {
  const [pw, setPw] = useState(""), [busy, setBusy] = useState(false), toast = useToast();
  return <form className="flex max-w-lg flex-wrap items-end gap-3" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const r = await setPassword(pw); setBusy(false); toast(r.ok ? "Password changed." : r.error!, !r.ok); if (r.ok) setPw(""); }}><div className="flex-1 basis-60"><label className="label" htmlFor="np">New password</label><input id="np" type="password" minLength={8} maxLength={72} required autoComplete="new-password" className="field" value={pw} onChange={(e) => setPw(e.target.value)} /></div><button className="btn btn-quiet" disabled={busy}>Change password</button></form>;
}
/* eslint-disable @next/next/no-location-assign-relative-destination -- a full page load drops everything cached for the old session */
export function DeleteAccount() {
  const [open, setOpen] = useState(false), [text, setText] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  return <><button type="button" className="btn btn-danger" onClick={() => setOpen(true)}>Delete my account</button><Modal open={open} onClose={() => setOpen(false)} title="Delete your account?"><form onSubmit={async (e) => { e.preventDefault(); setBusy(true); const r = await deleteAccount(text); if (r.ok) window.location.assign("/"); else { setBusy(false); setError(r.error!); } }}><p>Your profile, every creation, every response and all photos will be deleted. Links you have shared will stop working. This cannot be undone.</p><label className="label mt-4" htmlFor="del">Type DELETE to confirm</label><input id="del" className="field" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />{error && <p className="err mt-1" role="alert">{error}</p>}<div className="mt-5 flex justify-end gap-3"><button type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>Keep my account</button><button className="btn btn-danger" disabled={busy || text.trim().toLowerCase() !== "delete"}>Delete everything</button></div></form></Modal></>;
}
