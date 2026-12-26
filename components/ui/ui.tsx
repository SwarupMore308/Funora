"use client";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";

/** Native <dialog>: focus trapping, Escape and the backdrop come from the browser. */
export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] ${wide ? "max-w-2xl" : "max-w-md"} rounded-[22px] bg-white p-0 text-ink backdrop:bg-ink/60`}>
      {open && <div className="p-5 sm:p-7"><div className="mb-4 flex items-start justify-between gap-4"><h2 id={id} className="text-2xl">{title}</h2><button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-xl hover:bg-mist"><X /></button></div>{children}</div>}
    </dialog>
  );
}

type Toast = { id: number; text: string; bad?: boolean };
const ToastCtx = createContext<(text: string, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((text: string, bad?: boolean) => { const id = Date.now() + Math.random(); setList((l) => [...l.slice(-2), { id, text, bad }]); setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4500); }, []);
  return <ToastCtx.Provider value={push}>{children}<div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6">{list.map((t) => <p key={t.id} className={`pop pointer-events-auto max-w-md rounded-2xl px-5 py-3 font-bold text-white ${t.bad ? "bg-[#a3122e]" : "bg-ink"}`}>{t.text}</p>)}</div></ToastCtx.Provider>;
}

/** Asks before anything that cannot be undone. */
export function ConfirmButton({ label, title, body, confirm, onConfirm, className = "btn btn-danger btn-sm" }: { label: React.ReactNode; title: string; body: string; confirm: string; onConfirm: () => Promise<void> | void; className?: string }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  return <><button type="button" className={className} onClick={() => setOpen(true)}>{label}</button><Modal open={open} onClose={() => setOpen(false)} title={title}><p>{body}</p><div className="mt-6 flex justify-end gap-3"><button type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>Keep it</button><button type="button" className="btn btn-danger" disabled={busy} onClick={async () => { setBusy(true); await onConfirm(); setBusy(false); setOpen(false); }}>{confirm}</button></div></Modal></>;
}
export const Empty = ({ art, title, children }: { art: React.ReactNode; title: string; children: React.ReactNode }) => <div className="rounded-[22px] bg-mist px-6 py-14 text-center"><div className="mx-auto w-28">{art}</div><h2 className="mt-4 text-2xl">{title}</h2><div className="mx-auto mt-2 max-w-md text-muted">{children}</div></div>;
