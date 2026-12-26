"use client";
import { useEffect, useState } from "react";
import { Check, Copy, Download, ExternalLink, FileText, QrCode, Share2 } from "lucide-react";
import { downloadQr, exportCard, track } from "@/lib/client";
import { useToast } from "@/components/ui/ui";

export const WhatsAppIcon = ({ className = "size-5" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2Zm0 18.200a8.200 8.200 0 0 1-4.200-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8s-.4-.1-.6.100-.6.800-.8 1-.3.200-.5.100a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.200-.4.700-1.300a.5.5 0 0 0 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.300 2.900 2.900 0 0 0-.9 2.200 5 5 0 0 0 1.100 2.700 11.500 11.500 0 0 0 4.400 3.900c1.600.7 2.300.8 3.100.6a2.700 2.700 0 0 0 1.800-1.300 2.200 2.200 0 0 0 .1-1.200c0-.1-.2-.2-.4-.3Z" /></svg>;

/** Everything a creator can do with a published page. */
export function SharePanel({ slug, title, exportRoot }: { slug: string; title: string; exportRoot?: () => HTMLElement | null }) {
  const [origin, setOrigin] = useState(""), [copied, setCopied] = useState(false), [qr, setQr] = useState(""), [native, setNative] = useState(false), [busy, setBusy] = useState(false);
  const toast = useToast();
  useEffect(() => { setOrigin(location.origin); setNative(typeof navigator.share === "function"); }, []);
  const url = `${origin}/s/${slug}`, shared = () => track("share", { slug });
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); shared(); } catch { toast("Copying is blocked here. Press and hold the link to copy it.", true); } };
  const save = async (type: "png" | "pdf") => { const root = exportRoot?.(); if (!root) return; setBusy(true); try { await exportCard(root, slug, type); } catch (e) { toast((e as Error).message || "The download did not work. Try again.", true); } setBusy(false); };
  return (
    <div className="grid gap-4">
      <div className="flex gap-2"><input readOnly aria-label="Link to your page" className="field" value={url} onFocus={(e) => e.target.select()} /><button type="button" className="btn btn-quiet" onClick={copy}>{copied ? <Check size={18} /> : <Copy size={18} />}{copied ? "Copied" : "Copy"}</button></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <a className="btn text-white" style={{ background: "#0f7a43" }} href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={shared}><WhatsAppIcon />Send on WhatsApp</a>
        <a className="btn btn-quiet" href={`/s/${slug}`} target="_blank" rel="noopener"><ExternalLink size={18} />Open the page</a>
        {native && <button type="button" className="btn btn-quiet" onClick={() => navigator.share({ title, url }).then(shared).catch(() => {})}><Share2 size={18} />More apps</button>}
        <button type="button" className="btn btn-quiet" onClick={async () => { if (qr) return setQr(""); const { toDataURL } = await import("qrcode"); setQr(await toDataURL(url, { width: 480, margin: 1, color: { dark: "#2a1650", light: "#ffffff" } })); }}><QrCode size={18} />{qr ? "Hide QR code" : "Show QR code"}</button>
        {exportRoot && <><button type="button" className="btn btn-quiet" disabled={busy} onClick={() => save("png")}><Download size={18} />Download PNG</button><button type="button" className="btn btn-quiet" disabled={busy} onClick={() => save("pdf")}><FileText size={18} />Download PDF</button></>}
      </div>
      {qr && <div className="pop grid justify-items-center gap-3 rounded-2xl bg-mist p-5"><img src={qr} alt={`QR code for ${url}`} className="w-52 rounded-xl" /><button type="button" className="btn btn-quiet btn-sm" onClick={() => downloadQr(url, slug)}>Download for print</button></div>}
    </div>
  );
}
