"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eye, Monitor, Pencil, Redo2, RotateCcw, Smartphone, Undo2 } from "lucide-react";
import type { Activity, Content, CreationSettings, Design, Theme } from "@/types";
import { getFields } from "@/engines/fields";
import { cleanContent, cleanDesign, cleanSettings, publishProblems, titleFor } from "@/lib/content";
import { publishCreation, saveDraft } from "@/lib/actions/creations";
import { resolveLook, startersFor } from "@/lib/look";
import { LANGS } from "@/lib/i18n";
import { track } from "@/lib/client";
import { CreationView } from "@/components/creation/view";
import { SharePanel } from "@/components/sharing/share";
import { Modal, useToast } from "@/components/ui/ui";
import { DesignPanel, ThemeSwatch } from "./design-panel";
import { Field, type FieldCtx } from "./fields";

interface Doc { content: Content; design: Design; settings: CreationSettings }
export interface EditorProps {
  activity: Pick<Activity, "key" | "name" | "engine" | "mode" | "motifs" | "theme" | "slug" | "category" | "celebration">; initial: Doc; blank: Doc; id: string | null; publishedSlug: string | null;
  signedIn: boolean; themes: Theme[]; templates: { id: string; name: string; content: unknown; design: Partial<Design> }[]; ideas: string[]; reflective: boolean; backHref: string; today: string; exportable: boolean; notice?: string;
}
const TABS = [["content", "Words and photos"], ["design", "Design"], ["settings", "Sharing"]] as const;

export function Editor(p: EditorProps) {
  const { activity: a } = p;
  const router = useRouter(), toast = useToast();
  const [doc, setDoc] = useState<Doc>(p.initial), [id, setId] = useState(p.id), [slug, setSlug] = useState(p.publishedSlug);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("content"), [pane, setPane] = useState<"edit" | "preview">("edit"), [device, setDevice] = useState<"phone" | "desktop">("phone");
  const [saved, setSaved] = useState<"clean" | "dirty" | "saving" | "error">("clean"), [problems, setProblems] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false);
  const [share, setShare] = useState(false), [account, setAccount] = useState(false), [restored, setRestored] = useState(false);
  const past = useRef<Doc[]>([]), future = useRef<Doc[]>([]), lastTag = useRef({ tag: "", at: 0 }), previewRef = useRef<HTMLDivElement>(null), latest = useRef(doc), idRef = useRef(id), saving = useRef<Promise<string | null> | null>(null);
  const [, bump] = useState(0);
  latest.current = doc;
  const localKey = `funora:draft:${a.key}`;

  // Work started before signing in is kept in this browser and picked up again afterwards.
  useEffect(() => {
    track("creation_start", { key: a.key });
    if (p.id) return;
    let next: Doc | null = null;
    try { const raw = localStorage.getItem(localKey); if (raw) { const d = JSON.parse(raw) as Doc; next = { content: cleanContent(a.engine, a.mode, d.content), design: cleanDesign(d.design), settings: cleanSettings(d.settings) }; } } catch { /* storage unavailable */ }
    if (!next) try {
      const to = sessionStorage.getItem("funora:to");
      if (to && "to" in p.initial.content) { sessionStorage.removeItem("funora:to"); const old = p.initial.content.to as string; const c = structuredClone(p.initial.content); c.to = to; if (old && typeof c.headline === "string") c.headline = c.headline.replaceAll(old, to); setDoc({ ...p.initial, content: c }); }
    } catch { /* storage unavailable */ }
    if (next) { setDoc(next); setRestored(true); if (p.signedIn) setSaved("dirty"); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const change = useCallback((next: Doc, tag = "") => {
    const now = Date.now();
    // Typing in one field counts as a single undo step.
    if (!tag || tag !== lastTag.current.tag || now - lastTag.current.at > 900) past.current = [...past.current.slice(-60), latest.current];
    lastTag.current = { tag, at: now }; future.current = [];
    setDoc(next); setSaved("dirty");
  }, []);
  const undo = () => { const x = past.current.pop(); if (!x) return; future.current.push(doc); setDoc(x); setSaved("dirty"); lastTag.current.tag = ""; bump((n) => n + 1); };
  const redo = () => { const x = future.current.pop(); if (!x) return; past.current.push(doc); setDoc(x); setSaved("dirty"); bump((n) => n + 1); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || (e.target as HTMLElement).matches("input,textarea")) return; e.preventDefault(); if (e.shiftKey) redo(); else undo(); };
    addEventListener("keydown", onKey); return () => removeEventListener("keydown", onKey);
  });

  const persist = useCallback(async (): Promise<string | null> => {
    if (!p.signedIn) { try { localStorage.setItem(localKey, JSON.stringify(latest.current)); } catch { /* storage unavailable */ } setSaved("clean"); return null; }
    // One save at a time, so a slow first save can never create two copies.
    if (saving.current) await saving.current;
    const run = (async () => {
      const sent = latest.current;
      setSaved("saving");
      const r = await saveDraft({ id: idRef.current, activityKey: a.key, ...sent }).catch(() => ({ ok: false as const, error: "You seem to be offline. Your changes are still on this page.", data: undefined }));
      if (!r.ok || !r.data) { setSaved("error"); toast(r.error ?? "Saving failed.", true); return null; }
      if (!idRef.current) { idRef.current = r.data.id; setId(r.data.id); history.replaceState(null, "", `/create/${a.key}?id=${r.data.id}`); }
      try { localStorage.removeItem(localKey); } catch { /* storage unavailable */ }
      setSaved(latest.current === sent ? "clean" : "dirty");
      return r.data.id;
    })();
    saving.current = run; const out = await run; saving.current = null; return out;
  }, [a.key, localKey, p.signedIn, toast]);
  useEffect(() => { if (saved !== "dirty") return; const t = setTimeout(() => void persist(), 1400); return () => clearTimeout(t); }, [saved, doc, persist]);
  useEffect(() => { const warn = (e: BeforeUnloadEvent) => { if (saved === "saving" || (saved === "dirty" && p.signedIn)) e.preventDefault(); }; addEventListener("beforeunload", warn); return () => removeEventListener("beforeunload", warn); }, [saved, p.signedIn]);

  const publish = async () => {
    const found = publishProblems(a.engine, a.mode, doc.content);
    setProblems(found);
    if (Object.keys(found).length) { setTab("content"); setPane("edit"); toast(Object.values(found)[0]!, true); return; }
    if (!p.signedIn) { await persist(); setAccount(true); return; }
    setBusy(true);
    const cid = await persist();
    if (cid) { const r = await publishCreation(cid); if (r.ok && r.data) { setSlug(r.data.slug); setShare(true); } else { if (r.problems) setProblems(r.problems); toast(r.error ?? "Publishing failed.", true); } }
    setBusy(false);
  };

  const ctx: FieldCtx = { activityKey: a.key, creationId: id, signedIn: p.signedIn, onNeedAccount: () => { void persist(); setAccount(true); }, content: doc.content };
  const look = useMemo(() => resolveLook(doc.design, p.themes), [doc.design, p.themes]);
  const setDesign = (d: Partial<Design>, tag = "") => change({ ...doc, design: { ...doc.design, ...d } }, tag);
  const setSettings = (s: Partial<CreationSettings>) => change({ ...doc, settings: { ...doc.settings, ...s } });
  const next = encodeURIComponent(`/create/${a.key}${id ? `?id=${id}` : ""}`);
  const starters = startersFor(p.activity.theme, p.reflective);
  const status = !p.signedIn ? "Kept in this browser" : saved === "saving" ? "Saving…" : saved === "error" ? "Not saved" : saved === "dirty" ? "Unsaved changes" : id ? "Saved" : "Not saved yet";

  return (
    <div className="flex min-h-dvh flex-col bg-mist lg:h-dvh lg:overflow-hidden">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b-2 border-line bg-white px-3 py-2 sm:px-5">
        <Link href={p.backHref} className="btn btn-quiet btn-sm">Close</Link>
        <div className="min-w-0 flex-1"><h1 className="truncate text-lg leading-tight">{a.name}</h1><p className="truncate text-sm text-muted" role="status">{status}</p></div>
        <button type="button" className="grid size-11 place-items-center rounded-xl hover:bg-mist disabled:opacity-30" disabled={!past.current.length} onClick={undo} aria-label="Undo"><Undo2 size={20} /></button>
        <button type="button" className="hidden size-11 place-items-center rounded-xl hover:bg-mist disabled:opacity-30 sm:grid" disabled={!future.current.length} onClick={redo} aria-label="Redo"><Redo2 size={20} /></button>
        {slug && <button type="button" className="btn btn-quiet btn-sm hidden sm:inline-flex" onClick={() => setShare(true)}>Share</button>}
        <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={publish}>{busy ? "Publishing…" : slug ? "Publish changes" : "Publish"}</button>
      </header>
      <div className="flex min-h-0 flex-1">
        <div className={`${pane === "preview" ? "hidden lg:flex" : "flex"} w-full flex-col bg-white lg:w-[440px] lg:shrink-0 lg:border-r-2 lg:border-line`}>
          <div role="tablist" aria-label="Editor sections" className="flex border-b-2 border-line px-2">{TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-12 flex-1 border-b-4 px-1 text-[.95rem] font-bold ${tab === k ? "border-pink" : "border-transparent text-muted"}`}>{l}</button>)}</div>
          <div className="flex-1 px-4 pb-28 pt-5 lg:overflow-y-auto lg:pb-8" role="tabpanel">
            {p.notice && <p className="mb-4 rounded-xl bg-gold-soft px-4 py-3">{p.notice}</p>}
            {restored && <p className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-sky-soft px-4 py-3"><span>We kept your draft from last time.</span><button type="button" className="link shrink-0" onClick={() => { try { localStorage.removeItem(localKey); } catch { /* storage unavailable */ } setDoc(p.blank); setRestored(false); setSaved("clean"); }}>Start fresh</button></p>}
            {tab === "content" && <div className="grid gap-5">
              {!id && <details className="rounded-2xl bg-mist p-3" open={!restored}><summary className="font-display text-lg font-bold">Start from a template</summary><div className="mt-3 grid grid-cols-3 gap-1.5">
                {p.templates.map((t) => { const d = cleanDesign({ ...doc.design, ...t.design }); return <ThemeSwatch key={t.id} label={t.name} theme={p.themes.find((x) => x.key === d.theme) ?? p.themes[0]!} on={false} onClick={() => change({ ...doc, content: cleanContent(a.engine, a.mode, { ...doc.content, ...(t.content as object) }), design: d })} />; })}
                {starters.map((t) => { const th = p.themes.find((x) => x.key === t.design.theme); return th && <ThemeSwatch key={t.name} label={t.name} theme={th} on={doc.design.theme === th.key} onClick={() => setDesign({ ...t.design, palette: null, font: null, textColor: null, bgColor: null, ...(p.reflective ? { effect: "none" } : {}) })} />; })}
              </div></details>}
              {getFields(a.engine, a.mode).map((f) => <div key={f.key}><Field f={f} ctx={ctx} value={doc.content[f.key]!} error={problems[f.key]} onChange={(v) => { change({ ...doc, content: { ...doc.content, [f.key]: v } }, `c:${f.key}`); if (problems[f.key]) setProblems((x) => Object.fromEntries(Object.entries(x).filter(([k]) => k !== f.key))); }} />
                {f.key === "message" && p.ideas.length > 0 && <details className="mt-2"><summary className="link">Ideas for wording</summary><ul className="mt-2 grid gap-2">{p.ideas.map((x) => <li key={x}><button type="button" className="w-full rounded-xl border-2 border-line px-3 py-2 text-left hover:border-sky" onClick={() => change({ ...doc, content: { ...doc.content, message: x } })}>{x}</button></li>)}</ul></details>}</div>)}
            </div>}
            {tab === "design" && <><DesignPanel design={doc.design} set={setDesign} themes={p.themes} modeKey={`${a.engine}:${a.mode}`} motifs={a.motifs} ctx={ctx} reflective={p.reflective} /><button type="button" className="btn btn-quiet mt-8" onClick={() => change({ ...doc, design: p.blank.design })}><RotateCcw size={18} />Reset design</button></>}
            {tab === "settings" && <div className="grid gap-6">
              <div><label className="label" htmlFor="lang">Language of the buttons</label><p className="hint mb-1.5">Your own words stay as you wrote them.</p><select id="lang" className="field" value={doc.settings.language} onChange={(e) => setSettings({ language: e.target.value as CreationSettings["language"] })}>{LANGS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}</select></div>
              <fieldset><legend className="label">Who can find it</legend>{([["unlisted", "Only people with the link", "Search engines are told not to list it."], ["public", "Anyone, including search engines", "Choose this for public quizzes and polls, not personal pages."]] as const).map(([v, l, h]) => <label key={v} className="flex cursor-pointer gap-3 py-2"><input type="radio" name="vis" className="mt-1 size-5 accent-pink" checked={doc.settings.visibility === v} onChange={() => setSettings({ visibility: v })} /><span><span className="font-bold">{l}</span><span className="hint block">{h}</span></span></label>)}</fieldset>
              <div><label className="label" htmlFor="exp">Take it down automatically</label><p className="hint mb-1.5">Counted from the last time you publish.</p><select id="exp" className="field" value={doc.settings.expiresInDays ?? ""} onChange={(e) => setSettings({ expiresInDays: (Number(e.target.value) || null) as CreationSettings["expiresInDays"] })}><option value="">Never</option><option value="7">After 7 days</option><option value="30">After 30 days</option><option value="90">After 90 days</option></select></div>
              {slug && <SharePanel slug={slug} title={titleFor({ name: a.name } as Activity, doc.content)} exportRoot={p.exportable ? () => previewRef.current : undefined} />}
            </div>}
          </div>
        </div>
        <div className={`${pane === "edit" ? "hidden lg:flex" : "flex"} min-w-0 flex-1 flex-col`}>
          <div className="hidden items-center justify-center gap-2 py-3 lg:flex" role="group" aria-label="Preview size"><button type="button" aria-pressed={device === "phone"} className={`btn btn-sm ${device === "phone" ? "bg-ink text-white" : "btn-quiet"}`} onClick={() => setDevice("phone")}><Smartphone size={17} />Phone</button><button type="button" aria-pressed={device === "desktop"} className={`btn btn-sm ${device === "desktop" ? "bg-ink text-white" : "btn-quiet"}`} onClick={() => setDevice("desktop")}><Monitor size={17} />Desktop</button></div>
          <div className="flex min-h-0 flex-1 justify-center pb-20 lg:px-6 lg:pb-6"><div ref={previewRef} className={`w-full overflow-y-auto bg-white lg:border-[10px] lg:border-ink ${device === "phone" ? "lg:max-w-[410px] lg:rounded-[38px]" : "lg:rounded-2xl"}`}><CreationView activity={a} content={doc.content} design={doc.design} look={look} lang={doc.settings.language} mode="preview" today={p.today} className="min-h-full" /></div></div>
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 gap-2 border-t-2 border-line bg-white p-2.5 lg:hidden"><button type="button" aria-pressed={pane === "edit"} className={`btn ${pane === "edit" ? "bg-ink text-white" : "btn-quiet"}`} onClick={() => setPane("edit")}><Pencil size={18} />Edit</button><button type="button" aria-pressed={pane === "preview"} className={`btn ${pane === "preview" ? "bg-ink text-white" : "btn-quiet"}`} onClick={() => setPane("preview")}><Eye size={18} />Preview</button></div>

      <Modal open={share} onClose={() => setShare(false)} title="Published. Now send it." wide>{slug && <SharePanel slug={slug} title={titleFor({ name: a.name } as Activity, doc.content)} exportRoot={p.exportable ? () => previewRef.current : undefined} />}<p className="mt-5"><button type="button" className="link" onClick={() => router.push("/dashboard/creations")}>Go to my creations</button></p></Modal>
      <Modal open={account} onClose={() => setAccount(false)} title="Create a free account to continue"><p>Your draft is kept in this browser. Once you sign in you can add photos, publish and see responses.</p><div className="mt-6 grid gap-3"><Link className="btn btn-primary" href={`/register?next=${next}`}>Create an account</Link><Link className="btn btn-quiet" href={`/login?next=${next}`}>I already have one</Link></div></Modal>
    </div>
  );
}
