"use client";
import { useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Shuffle, Trash2, X } from "lucide-react";
import type { Content, ContentValue, FieldDef, ListItem, Question, QuestionType } from "@/types";
import { LINE_PACKS, packsFor } from "@/content/packs";
import { mediaUrl } from "@/components/creation/parts";
import { newId } from "@/lib/content";
import { upload } from "@/lib/client";

export interface FieldCtx { activityKey: string; creationId: string | null; signedIn: boolean; onNeedAccount: () => void; content: Content }
type P<T = ContentValue> = { f: FieldDef; value: T; onChange: (v: ContentValue) => void; ctx: FieldCtx; error?: string };

function PhotoInput({ value, onChange, ctx, label, small = false }: { value: string; onChange: (v: string) => void; ctx: FieldCtx; label: string; small?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const pick = async (file?: File) => { if (!file) return; setBusy(true); setErr(""); try { onChange(await upload(file, { creation: ctx.creationId })); } catch (e) { setErr((e as Error).message); } setBusy(false); if (ref.current) ref.current.value = ""; };
  return (
    <div>
      <div className="flex items-center gap-3">
        <button type="button" disabled={busy} onClick={() => (ctx.signedIn ? ref.current?.click() : ctx.onNeedAccount())} className={`grid shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-[#bfaedd] bg-mist text-muted hover:border-sky ${small ? "size-14" : "size-24"}`} aria-label={value ? `Change ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}>
          {busy ? <span className="text-sm font-bold">Adding…</span> : value ? <img src={mediaUrl(value)} alt="" className="h-full w-full object-cover" /> : <ImagePlus size={small ? 20 : 28} />}
        </button>
        {value ? <button type="button" className="btn btn-quiet btn-sm" onClick={() => onChange("")}>Remove</button> : !small && <p className="hint">JPG, PNG or WebP. It is made smaller on your device first.</p>}
      </div>
      {err && <p className="err mt-1" role="alert">{err}</p>}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}

function PhotosInput({ f, value, onChange, ctx }: P<string[]>) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0), [err, setErr] = useState("");
  const max = f.max ?? 9;
  const add = async (files: FileList | null) => {
    if (!files) return;
    setErr("");
    const list = [...files].slice(0, max - value.length), out = [...value];
    for (let i = 0; i < list.length; i++) { setBusy(list.length - i); try { out.push(await upload(list[i]!, { creation: ctx.creationId })); onChange([...out]); } catch (e) { setErr((e as Error).message); break; } }
    setBusy(0); if (ref.current) ref.current.value = "";
  };
  const move = (i: number, d: number) => { const o = [...value]; [o[i], o[i + d]] = [o[i + d]!, o[i]!]; onChange(o); };
  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((x, i) => <div key={x} className="relative aspect-square overflow-hidden rounded-xl bg-mist"><img src={mediaUrl(x)} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" /><button type="button" onClick={() => onChange(value.filter((y) => y !== x))} aria-label={`Remove photo ${i + 1}`} className="absolute right-1 top-1 grid size-8 place-items-center rounded-lg bg-white/95"><X size={16} /></button>{i > 0 && <button type="button" onClick={() => move(i, -1)} aria-label={`Move photo ${i + 1} earlier`} className="absolute bottom-1 left-1 grid size-8 place-items-center rounded-lg bg-white/95"><ArrowUp size={16} className="-rotate-90" /></button>}</div>)}
        {value.length < max && <button type="button" disabled={busy > 0} onClick={() => (ctx.signedIn ? ref.current?.click() : ctx.onNeedAccount())} className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-[#bfaedd] bg-mist text-muted">{busy ? <span className="text-sm font-bold">Adding {busy}…</span> : <span className="grid justify-items-center gap-1 text-sm font-bold"><ImagePlus />Add photos</span>}</button>}
      </div>
      <p className="hint mt-1">{value.length} of {max}</p>{err && <p className="err" role="alert">{err}</p>}
      <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={(e) => add(e.target.files)} />
    </div>
  );
}

const RowTools = ({ i, n, name, move, remove }: { i: number; n: number; name: string; move: (d: number) => void; remove: () => void }) => <span className="flex"><button type="button" className="grid size-10 place-items-center rounded-lg hover:bg-mist disabled:opacity-30" disabled={i === 0} onClick={() => move(-1)} aria-label={`Move ${name} up`}><ArrowUp size={17} /></button><button type="button" className="grid size-10 place-items-center rounded-lg hover:bg-mist disabled:opacity-30" disabled={i === n - 1} onClick={() => move(1)} aria-label={`Move ${name} down`}><ArrowDown size={17} /></button><button type="button" className="grid size-10 place-items-center rounded-lg text-[#b3122f] hover:bg-pink-soft" onClick={remove} aria-label={`Delete ${name}`}><Trash2 size={17} /></button></span>;
const swap = <T,>(xs: T[], i: number, d: number) => { const o = [...xs]; [o[i], o[i + d]] = [o[i + d]!, o[i]!]; return o; };

function ListInput({ f, value, onChange, ctx }: P<ListItem[]>) {
  const single = f.item!.length === 1 && f.item![0]!.type !== "image";
  const blank = (): ListItem => ({ id: newId(), ...Object.fromEntries(f.item!.map((s) => [s.key, s.type === "select" ? s.options![0]!.value : ""])) });
  const set = (i: number, k: string, v: string) => onChange(value.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <div className="grid gap-3">
      {value.map((row, i) => single ? (
        <div key={row.id} className="flex items-start gap-1"><textarea rows={1} className="field min-h-[46px] flex-1 [field-sizing:content]" aria-label={`${f.itemLabel} ${i + 1}`} maxLength={f.item![0]!.max} value={row[f.item![0]!.key] ?? ""} onChange={(e) => set(i, f.item![0]!.key, e.target.value)} /><button type="button" className="grid size-[46px] shrink-0 place-items-center rounded-lg text-[#b3122f] hover:bg-pink-soft" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Delete ${f.itemLabel} ${i + 1}`}><Trash2 size={17} /></button></div>
      ) : (
        <fieldset key={row.id} className="rounded-2xl border-2 border-line p-3"><div className="mb-2 flex items-center justify-between"><legend className="contents"><span className="font-bold">{f.itemLabel} {i + 1}</span></legend><RowTools i={i} n={value.length} name={`${f.itemLabel} ${i + 1}`} move={(d) => onChange(swap(value, i, d))} remove={() => onChange(value.filter((_, j) => j !== i))} /></div><div className="grid gap-3">{f.item!.map((s) => <Field key={s.key} f={s} value={row[s.key] ?? ""} onChange={(v) => set(i, s.key, v as string)} ctx={ctx} />)}</div></fieldset>
      ))}
      {value.length < (f.max ?? 30) && <button type="button" className="btn btn-quiet btn-sm justify-self-start" onClick={() => onChange([...value, blank()])}><Plus size={17} />Add {f.itemLabel?.toLowerCase()}</button>}
    </div>
  );
}

const TYPES: [QuestionType, string][] = [["choice", "Multiple choice"], ["truefalse", "True or false"], ["image", "Picture options"], ["text", "Typed answer"]];
function QuestionsInput({ f, value, onChange, ctx }: P<Question[]>) {
  const m = f.questionMode, scored = m === "scored" || m === "match";
  const results = (ctx.content.results ?? []) as ListItem[];
  const set = (i: number, patch: Partial<Question>) => onChange(value.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const opt = (q: Question, i: number, k: number, patch: object) => set(i, { options: q.options.map((o, j) => (j === k ? { ...o, ...patch } : o)) });
  const retype = (q: Question, type: QuestionType): Partial<Question> => type === "truefalse" ? { type, options: [{ id: "o1", text: "True" }, { id: "o2", text: "False" }], answer: "o1" } : type === "text" ? { type, options: [], answer: "" } : { type, options: q.options.length >= 2 && q.type !== "truefalse" ? q.options : [{ id: "o1", text: "" }, { id: "o2", text: "" }], answer: q.type === "text" ? "" : q.answer };
  const add = () => onChange([...value, { id: newId(), type: "choice", prompt: "", options: [{ id: "o1", text: "", ...(m === "personality" ? { result: results[0]?.id } : {}) }, { id: "o2", text: "", ...(m === "personality" ? { result: results[1]?.id } : {}) }] }]);
  return (
    <div className="grid gap-4">
      {value.map((q, i) => (
        <fieldset key={q.id} className="rounded-2xl border-2 border-line p-3">
          <div className="mb-2 flex items-center justify-between"><legend className="contents"><span className="font-bold">Question {i + 1}</span></legend><RowTools i={i} n={value.length} name={`question ${i + 1}`} move={(d) => onChange(swap(value, i, d))} remove={() => onChange(value.filter((_, j) => j !== i))} /></div>
          <div className="grid gap-3">
            {m === "scored" && <select className="field" aria-label={`Type of question ${i + 1}`} value={q.type} onChange={(e) => set(i, retype(q, e.target.value as QuestionType))}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
            <textarea rows={1} className="field [field-sizing:content]" maxLength={240} placeholder="Write the question" aria-label={`Question ${i + 1}`} value={q.prompt} onChange={(e) => set(i, { prompt: e.target.value })} />
            <PhotoInput small label={`Picture for question ${i + 1}`} value={q.image ?? ""} onChange={(v) => set(i, { image: v || undefined })} ctx={ctx} />
            {q.type === "text" ? <label><span className="hint">Accepted answers. Separate spellings with |</span><input className="field mt-1" maxLength={300} value={q.answer ?? ""} placeholder="Bruno | bruno the dog" onChange={(e) => set(i, { answer: e.target.value })} /></label>
              : <div className="grid gap-2">{scored && <p className="hint">Tap the circle beside {m === "match" ? "your own answer" : "the right answer"}.</p>}{q.options.map((o, k) => (
                <div key={o.id} className="grid gap-2"><div className="flex items-center gap-2">
                  {scored && <input type="radio" name={`ans-${q.id}`} checked={q.answer === o.id} onChange={() => set(i, { answer: o.id })} className="size-6 shrink-0 accent-pink" aria-label={`Option ${k + 1} is right`} />}
                  <input className="field" maxLength={120} placeholder={`Option ${k + 1}`} aria-label={`Question ${i + 1}, option ${k + 1}`} value={o.text} readOnly={q.type === "truefalse"} onChange={(e) => opt(q, i, k, { text: e.target.value })} />
                  {q.type !== "truefalse" && q.options.length > 2 && <button type="button" className="grid size-10 shrink-0 place-items-center rounded-lg hover:bg-mist" aria-label={`Remove option ${k + 1}`} onClick={() => set(i, { options: q.options.filter((_, j) => j !== k), answer: q.answer === o.id ? "" : q.answer })}><X size={17} /></button>}</div>
                  {(q.type === "image" || m === "poll") && <PhotoInput small label={`Photo for option ${k + 1}`} value={o.image ?? ""} onChange={(v) => opt(q, i, k, { image: v || undefined })} ctx={ctx} />}
                  {m === "personality" && <select className="field" aria-label={`Option ${k + 1} leads to`} value={o.result ?? ""} onChange={(e) => opt(q, i, k, { result: e.target.value })}><option value="">Leads to…</option>{results.map((r) => <option key={r.id} value={r.id}>{r.title || "Untitled result"}</option>)}</select>}
                </div>))}
                {q.type !== "truefalse" && q.options.length < 6 && <button type="button" className="btn btn-quiet btn-sm justify-self-start" onClick={() => set(i, { options: [...q.options, { id: newId(), text: "" }] })}><Plus size={16} />Add option</button>}</div>}
          </div>
        </fieldset>
      ))}
      {value.length < (f.max ?? 25) && <button type="button" className="btn btn-quiet justify-self-start" onClick={add}><Plus size={18} />Add question</button>}
    </div>
  );
}

function Generator({ f, value, onChange, ctx }: P<string>) {
  const pack = LINE_PACKS.find((p) => p.for === ctx.activityKey) ?? LINE_PACKS[1]!;
  const [level, setLevel] = useState("all");
  const shuffle = () => { const name = (ctx.content.name as string)?.trim() || "You"; const pool = pack.items.filter((x) => level === "all" || x.level === level).map((x) => x.text.replaceAll("{name}", name)).filter((x) => x !== value); onChange(pool[Math.floor(Math.random() * pool.length)] ?? value); };
  return <div className="grid gap-2"><textarea className="field" rows={3} aria-label={f.label} maxLength={f.max} value={value} onChange={(e) => onChange(e.target.value)} /><div className="flex gap-2"><select className="field !w-auto" aria-label="Strength" value={level} onChange={(e) => setLevel(e.target.value)}><option value="all">Any strength</option><option value="easy">Gentle</option><option value="medium">Medium</option><option value="bold">Strong</option></select><button type="button" className="btn btn-gold" onClick={shuffle}><Shuffle size={18} />Shuffle</button></div></div>;
}

/** Draws the right control for any field definition. */
export function Field({ f, value, onChange, ctx, error }: P) {
  const id = useId();
  const bad = !!error;
  if (f.type === "toggle") return <label className="flex min-h-11 cursor-pointer items-start gap-3"><input type="checkbox" className="mt-1 size-5 shrink-0 accent-pink" checked={value === true} onChange={(e) => onChange(e.target.checked)} /><span><span className="font-bold">{f.label}</span>{f.help && <span className="hint block">{f.help}</span>}</span></label>;
  const packs = f.type === "packs" ? packsFor(ctx.activityKey) : [];
  if (f.type === "packs" && !packs.length) return null;
  const group = ["image", "images", "list", "questions", "packs", "generator"].includes(f.type);
  const control = () => {
    switch (f.type) {
      case "textarea": return <textarea id={id} className="field [field-sizing:content]" rows={3} maxLength={f.max} placeholder={f.placeholder} aria-invalid={bad} value={value as string} onChange={(e) => onChange(e.target.value)} />;
      case "select": return <select id={id} className="field" value={value as string} onChange={(e) => onChange(e.target.value)}>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
      case "date": case "time": return <input id={id} type={f.type} className="field" aria-invalid={bad} value={value as string} onChange={(e) => onChange(e.target.value)} />;
      case "url": return <input id={id} type="url" inputMode="url" className="field" placeholder="https://" value={value as string} onChange={(e) => onChange(e.target.value)} />;
      case "image": return <PhotoInput label={f.label} value={value as string} onChange={onChange} ctx={ctx} />;
      case "images": return <PhotosInput {...{ f, onChange, ctx }} value={value as string[]} />;
      case "list": return <ListInput {...{ f, onChange, ctx }} value={value as ListItem[]} />;
      case "questions": return <QuestionsInput {...{ f, onChange, ctx }} value={value as Question[]} />;
      case "generator": return <Generator {...{ f, onChange, ctx }} value={value as string} />;
      case "packs": return <div className="flex flex-wrap gap-2">{packs.map((p) => { const on = (value as string[]).includes(p.key); return <button key={p.key} type="button" aria-pressed={on} className={`btn btn-sm ${on ? "bg-ink text-white" : "btn-quiet"}`} onClick={() => onChange(on ? (value as string[]).filter((x) => x !== p.key) : [...(value as string[]), p.key])}>{p.name}</button>; })}</div>;
      default: return <input id={id} className="field" maxLength={f.max} placeholder={f.placeholder} aria-invalid={bad} value={value as string} onChange={(e) => onChange(e.target.value)} />;
    }
  };
  return <div role={group ? "group" : undefined} aria-labelledby={group ? `${id}-l` : undefined}>{group ? <p id={`${id}-l`} className="label">{f.label}</p> : <label htmlFor={id} className="label">{f.label}</label>}{f.help && <p className="hint mb-1.5">{f.help}</p>}{control()}{error && <p className="err mt-1" role="alert">{error}</p>}</div>;
}
