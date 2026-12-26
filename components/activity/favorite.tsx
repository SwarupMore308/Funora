"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { isFavorite, toggleFavorite } from "@/lib/actions/creations";
import { useToast } from "@/components/ui/ui";
export function FavoriteButton({ activityKey, initial }: { activityKey: string; initial?: boolean }) {
  const [on, setOn] = useState(initial ?? false), toast = useToast(), router = useRouter();
  useEffect(() => { if (initial === undefined && document.cookie.includes("fn_auth=1")) void isFavorite(activityKey).then(setOn).catch(() => {}); }, [activityKey, initial]);
  return <button type="button" aria-pressed={on} className="btn btn-quiet" onClick={async () => { const next = !on; setOn(next); const r = await toggleFavorite(activityKey, next); if (!r.ok) { setOn(!next); if (r.error?.startsWith("Sign in")) router.push(`/login?next=${encodeURIComponent(location.pathname)}`); else toast(r.error ?? "That did not save.", true); } }}><Heart size={19} className={on ? "fill-pink text-pink" : ""} />{on ? "Saved" : "Save"}</button>;
}
export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false), toast = useToast();
  return <button type="button" className="btn btn-quiet btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1800); } catch { toast("Copying is blocked in this browser.", true); } }}>{done ? "Copied" : "Copy"}</button>;
}
