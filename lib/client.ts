"use client";
/** Browser-side helpers: counting, image shrinking and export. */
export function track(event: string, ref: { key?: string; slug?: string }) {
  try { navigator.sendBeacon("/api/track", JSON.stringify({ event, ...ref })); } catch { /* never block the page */ }
}

/** Shrinks a photo on the device. Re-encoding also drops location and camera data. */
export async function shrink(file: File, maxSide = 1600, maxBytes = 900_000): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Choose a photo file.");
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { throw new Error("This photo format is not supported by your browser. Try a JPG or PNG."); }
  let side = Math.min(maxSide, Math.max(bmp.width, bmp.height));
  for (let quality = 0.84; ; quality -= 0.12) {
    const k = side / Math.max(bmp.width, bmp.height), canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bmp.width * k)); canvas.height = Math.max(1, Math.round(bmp.height * k));
    const g = canvas.getContext("2d")!;
    g.imageSmoothingQuality = "high"; g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height); g.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const make = (t: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, t, quality));
    let blob = await make("image/webp");
    if (blob?.type !== "image/webp") blob = await make("image/jpeg"); // Safari cannot encode WebP
    if (blob && (blob.size <= maxBytes || quality < 0.4)) { bmp.close(); return blob; }
    if (quality < 0.6) side = Math.round(side * 0.8);
  }
}
export async function upload(file: File, opts: { creation?: string | null; avatar?: boolean } = {}): Promise<string> {
  const blob = await shrink(file, opts.avatar ? 400 : 1600, opts.avatar ? 200_000 : 900_000);
  const q = new URLSearchParams(opts.avatar ? { kind: "avatar" } : opts.creation ? { creation: opts.creation } : {});
  const res = await fetch(`/api/upload?${q}`, { method: "POST", body: blob, headers: { "Content-Type": blob.type } });
  const out = (await res.json().catch(() => ({}))) as { ref?: string; path?: string; error?: string };
  if (!res.ok) throw new Error(out.error ?? "The photo could not be uploaded.");
  return (out.ref ?? out.path)!;
}

const save = (href: string, name: string) => { const a = document.createElement("a"); a.href = href; a.download = name; a.click(); };
/** Saves the card inside `root` as a picture or a one-page PDF. */
export async function exportCard(root: HTMLElement, name: string, type: "png" | "pdf") {
  const node = root.querySelector<HTMLElement>("[data-export]");
  if (!node) throw new Error("This design is shared as a link and has no single picture to download.");
  const { toCanvas } = await import("html-to-image");
  const page = getComputedStyle(node.closest(".creation")!);
  const canvas = await toCanvas(node, {
    pixelRatio: Math.min(4, 1400 / node.offsetWidth), cacheBust: false, preferredFontFormat: "woff2",
    filter: (n) => !(n instanceof HTMLElement && n.dataset.noexport !== undefined),
    style: { margin: "0", padding: "24px", background: page.backgroundImage !== "none" ? page.backgroundImage : page.backgroundColor, color: page.color, fontFamily: page.fontFamily, fontSize: page.fontSize },
    width: node.offsetWidth + 32, height: node.offsetHeight + 32,
  });
  if (type === "png") return save(canvas.toDataURL("image/png"), `${name}.png`);
  const { jsPDF } = await import("jspdf");
  const land = canvas.width > canvas.height;
  const pdf = new jsPDF({ orientation: land ? "landscape" : "portrait", unit: "mm", format: "a4" });
  const [w, h] = [pdf.internal.pageSize.getWidth() - 20, pdf.internal.pageSize.getHeight() - 20], k = Math.min(w / canvas.width, h / canvas.height);
  pdf.addImage(canvas.toDataURL("image/jpeg", 0.94), "JPEG", 10 + (w - canvas.width * k) / 2, 10 + (h - canvas.height * k) / 2, canvas.width * k, canvas.height * k);
  pdf.save(`${name}.pdf`);
}
export async function downloadQr(url: string, name: string) { const { toDataURL } = await import("qrcode"); save(await toDataURL(url, { width: 1024, margin: 2, color: { dark: "#2a1650", light: "#ffffff" } }), `${name}-qr.png`); }
