"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { Motif } from "@/components/art/art";
import { daysUntil } from "@/lib/dates";
import type { EngineProps } from "./view";
import { useLive } from "./context";
import { MessageForm, Photo, rows, s, strs, useSend } from "./parts";

const Art = ({ size = "clamp(110px, 34cqi, 200px)" }: { size?: string }) => {
  const { activity } = useLive();
  const [a, b, c] = activity.motifs;
  return <div className="flex items-end justify-center" aria-hidden="true"><Motif name={b ?? a!} style={{ width: `calc(${size} * .52)`, marginRight: "-4%", rotate: "-10deg" }} /><Motif name={a!} style={{ width: size }} /><Motif name={c ?? a!} style={{ width: `calc(${size} * .52)`, marginLeft: "-4%", rotate: "10deg" }} /></div>;
};
const Reply = ({ label }: { label?: string }) => {
  const { t } = useLive();
  const [open, setOpen] = useState(false);
  return <div className="mx-auto mt-6 w-full max-w-md no-print" data-noexport>{open ? <div className="sheet pop"><MessageForm kind="reply" label={label ?? t.yourMessage} note={t.sentPrivate} /></div> : <div className="text-center"><button type="button" className="cbtn" onClick={() => setOpen(true)}>{t.reply}</button></div>}</div>;
};

function Card({ content, design, look }: EngineProps) {
  const { t, activity } = useLive();
  const photo = s(content.photo), layout = design.layout, from = s(content.from), to = s(content.to), headline = s(content.headline);
  const showTo = to && !headline.toLowerCase().includes(to.toLowerCase());
  const body = <>{showTo && <p className="mb-2 opacity-90">{t.dear} <strong>{to}</strong></p>}<p className="txt">{s(content.message)}</p>{from && <p className="disp t-md mt-5">{from}</p>}</>;
  const frame = `frame-${look.frame}`;
  return (
    <div className="flex flex-1 flex-col justify-center px-4 py-14 @2xl:px-8">
      <div data-export className="mx-auto w-full max-w-xl p-2">
        {layout === "bold" ? (
          <div className="text-center"><Art size="clamp(130px, 42cqi, 240px)" /><h1 className="disp t-xl mt-3">{headline}</h1>{photo && <Photo src={photo} className="mx-auto mt-6 aspect-square w-3/5 rounded-full border-8 border-[var(--surface)]" />}<div className="sheet mt-6 text-left">{body}</div></div>
        ) : layout === "photo" ? (
          <div className={`sheet overflow-hidden !p-0 ${frame}`}>{photo ? <Photo src={photo} className="aspect-[4/3] w-full" /> : <div className="bg-[var(--b)] px-4 pb-4 pt-8"><Art /></div>}<div className="p-6 pb-8 @2xl:p-9"><h1 className="disp t-lg mb-3">{headline}</h1>{body}</div></div>
        ) : layout === "postcard" ? (
          <div className={`sheet ${frame}`}><div className="mb-4 flex items-start justify-between gap-4"><h1 className="disp t-lg">{headline}</h1><div className="shrink-0 rotate-3 border-[3px] border-dotted border-[var(--b)] bg-[var(--bg2)] p-1.5"><Motif name={activity.motifs[0]!} style={{ width: "clamp(48px, 15cqi, 82px)" }} /></div></div>{photo && <Photo src={photo} className="mb-5 aspect-[16/10] w-full rounded-lg" />}{body}</div>
        ) : (
          <div className={`sheet text-center ${frame}`}><Art />{photo && <Photo src={photo} className="mx-auto mt-4 aspect-square w-1/2 rounded-full border-4 border-[var(--b)]" />}<h1 className="disp t-lg mb-3 mt-4">{headline}</h1><div>{body}</div></div>
        )}
      </div>
      {content.allowReply === true && <Reply />}
    </div>
  );
}

function Letter({ content }: EngineProps) {
  const { t, mode, activity } = useLive();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16">
      <AnimatePresence mode="wait" initial={false}>
        {!open ? (
          <motion.button key="env" type="button" onClick={() => setOpen(true)} exit={{ y: 40, opacity: 0, scale: 0.94 }} transition={{ duration: 0.3 }} className="w-full max-w-md text-center" aria-label={`${t.open}. ${s(content.envelope)}`}>
            <div className="relative mx-auto aspect-[3/2] w-full">
              <div className="absolute inset-0 rounded-xl bg-[var(--surface)]" />
              <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full" aria-hidden="true"><path d="M8 192 118 98M292 192 182 98" stroke="var(--b)" strokeWidth="3" strokeLinecap="round" /><path d="M0 14A14 14 0 0 1 14 0h272a14 14 0 0 1 14 14L156 116a10 10 0 0 1-12 0Z" fill="var(--b)" /></svg>
              <span className="absolute left-1/2 top-[56%] grid w-[23%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[6px] border-[var(--a)] bg-[var(--bg)] p-[3.5%]"><Motif name={activity.motifs.find((m) => m !== "envelope") ?? "heart"} className="w-full" /></span>
            </div>
            {s(content.to) && <p className="disp t-lg mt-6">{s(content.to)}</p>}
            <p className="t-md mt-1">{s(content.envelope)}</p>
            <span className="cbtn mt-5">{t.open}</span>
          </motion.button>
        ) : (
          <motion.div key="paper" initial={{ y: 70, opacity: 0, rotateX: -35 }} animate={{ y: 0, opacity: 1, rotateX: 0 }} transition={{ type: "spring", stiffness: 130, damping: 17 }} className="w-full max-w-xl">
            <article className="sheet !rounded-md" style={{ backgroundImage: "repeating-linear-gradient(transparent 0 calc(1.9em - 1px), color-mix(in srgb, var(--c) 24%, transparent) calc(1.9em - 1px) 1.9em)", lineHeight: "1.9em" }}>
              <h1 className="disp t-lg mb-3">{s(content.headline)}</h1>
              <Photo src={s(content.photo)} className="float-right mb-3 ml-4 w-2/5 rotate-3 border-[6px] border-white shadow-md" />
              <p className="txt" style={{ fontFamily: "var(--display), var(--body)" }}>{s(content.message)}</p>
              {s(content.from) && <p className="disp t-md mt-4 text-right">{s(content.from)}</p>}
            </article>
            {content.allowReply === true && <Reply />}
            {mode !== "live" && <p className="mt-4 text-center no-print"><button type="button" className="font-bold underline" onClick={() => setOpen(false)}>Seal it again</button></p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Countdown({ date }: { date: string }) {
  const { t, today } = useLive();
  const d = date ? daysUntil(date, today) : -1;
  if (d < 0) return null;
  return <p className="inline-flex items-baseline gap-2 rounded-2xl bg-[var(--a)] px-5 py-2 text-[var(--on-a)]">{d === 0 ? <span className="disp t-md">{t.today}</span> : <><span className="disp t-lg tabular-nums">{d}</span><span className="font-bold">{t.days}</span></>}</p>;
}

function Site({ content }: EngineProps) {
  const { activity } = useLive();
  const photos = strs(content.photos), sections = rows(content.sections);
  return (
    <div>
      <header className="px-5 pb-10 pt-16 text-center">{s(content.photo) ? <Photo src={s(content.photo)} className="mx-auto aspect-[4/5] max-h-[62vh] w-full max-w-md rounded-t-full border-[10px] border-[var(--surface)]" /> : <Art size="clamp(140px, 46cqi, 260px)" />}<h1 className="disp t-xl mx-auto mt-6 max-w-3xl">{s(content.headline)}</h1><p className="txt t-md mx-auto mt-4 max-w-xl">{s(content.message)}</p><div className="mt-6"><Countdown date={s(content.countdown)} /></div></header>
      <ol className="mx-auto grid max-w-3xl gap-10 px-5 pb-12">{sections.map((x, i) => (
        <li key={x.id} className={`grid items-center gap-5 ${x.photo ? "@2xl:grid-cols-2" : ""}`}><div className={x.photo && i % 2 ? "@2xl:order-2" : ""}>{x.photo && <Photo src={x.photo} className={`aspect-[4/3] w-full rounded-2xl border-[7px] border-[var(--surface)] ${i % 2 ? "rotate-2" : "-rotate-2"}`} />}</div><div className="sheet"><h2 className="disp t-md mb-1">{x.title}</h2><p className="txt">{x.text}</p></div></li>))}</ol>
      {photos.length > 0 && <div className="mx-auto grid max-w-4xl grid-cols-2 gap-2 px-3 pb-12 @2xl:grid-cols-4">{photos.map((p, i) => <Photo key={p} src={p} className={`aspect-square w-full rounded-xl ${i === 0 && photos.length % 2 ? "col-span-2 !aspect-[2/1] @2xl:col-span-1 @2xl:!aspect-square" : ""}`} />)}</div>}
      <footer className="bg-[var(--a)] px-5 py-14 text-center text-[var(--on-a)]"><Motif name={activity.motifs[1] ?? activity.motifs[0]!} className="mx-auto mb-3 w-20" /><p className="disp t-lg txt mx-auto max-w-2xl">{s(content.closing)}</p><p className="t-md mt-3">{s(content.from)}</p></footer>
      {content.allowReply === true && <div className="px-4 pb-14"><Reply /></div>}
    </div>
  );
}

function Proposal({ content }: EngineProps) {
  const { t } = useLive();
  const [step, setStep] = useState(0), [answer, setAnswer] = useState("");
  const { send, busy, error } = useSend();
  const choose = async (key: string, label: string) => { const r = await send({ kind: "reply", text: label, name: s(content.to) }); if (r.ok) setAnswer(key); };
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-5 py-16 text-center">
      {step === 0 ? <div className="pop max-w-xl"><Photo src={s(content.photo)} className="mx-auto mb-6 aspect-square w-3/5 rounded-full border-8 border-[var(--surface)]" />{!s(content.photo) && <Art />}{s(content.to) && <p className="t-md mt-4">{s(content.to)}</p>}<h1 className="disp t-lg mt-1">{s(content.headline)}</h1><p className="txt mt-4">{s(content.message)}</p><button type="button" className="cbtn mt-7" onClick={() => setStep(1)}>{t.next}</button></div>
        : answer ? <div className="pop max-w-xl" role="status"><Art size="clamp(150px, 48cqi, 260px)" /><p className="disp t-lg mt-5">{answer === "yes" ? s(content.yesMessage) || t.sent : t.sent}</p>{answer !== "yes" && <p className="mt-2">{t.sentPrivate}</p>}</div>
        : <div className="pop max-w-xl"><Motif name="ring" className="mx-auto w-28" /><h2 className="disp t-xl mt-4">{s(content.question)}</h2><div className="mt-8 grid gap-3"><button type="button" disabled={busy} className="cbtn t-md" onClick={() => choose("yes", s(content.yes))}>{s(content.yes)}</button><button type="button" disabled={busy} className="cbtn alt" onClick={() => choose("later", s(content.later))}>{s(content.later)}</button><button type="button" disabled={busy} className="cbtn alt" onClick={() => choose("no", s(content.no))}>{s(content.no)}</button></div>{error && <p role="alert" className="mt-3 font-bold">{error}</p>}{s(content.from) && <p className="mt-8">{t.from} {s(content.from)}</p>}</div>}
    </div>
  );
}

function Invite({ content, design, look }: EngineProps) {
  const { t, lang } = useLive();
  const date = s(content.date), time = s(content.time), photo = s(content.photo);
  const day = date ? new Intl.DateTimeFormat(`${lang}-IN`, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)) : "";
  const hour = time ? new Intl.DateTimeFormat(`${lang}-IN`, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(`2000-01-01T${time}:00Z`)) : "";
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-14">
      <div data-export className="w-full max-w-xl p-2"><div className={`sheet text-center ${design.layout === "bold" ? "" : `frame-${look.frame}`}`}>
        {photo ? <Photo src={photo} className={design.layout === "photo" ? "mx-auto aspect-[4/3] w-full rounded-xl" : "mx-auto aspect-square w-1/2 rounded-full border-4 border-[var(--b)]"} /> : <Art />}
        <h1 className={`disp mt-5 ${design.layout === "bold" ? "t-xl" : "t-lg"}`}>{s(content.headline)}</h1>{s(content.hosts) && <p className="mt-1">{t.hostedBy} <strong>{s(content.hosts)}</strong></p>}
        <p className="txt mt-4">{s(content.message)}</p>
        <div className="my-6 border-y-2 border-[var(--b)] py-4"><p className="disp t-md">{day}</p>{hour && <p className="font-bold">{hour}</p>}</div>
        <p className="txt font-medium">{s(content.venue)}</p>
        {s(content.mapUrl) && <a className="cbtn alt mt-4 no-print" data-noexport href={s(content.mapUrl)} target="_blank" rel="noopener noreferrer nofollow"><MapPin size={18} />{t.map}</a>}
      </div></div>
      {content.showCountdown === true && <div className="mt-6"><Countdown date={date} /></div>}
      {content.rsvp === true && <Rsvp />}
    </div>
  );
}
function Rsvp() {
  const { t } = useLive();
  const { send, busy, done, error, setError } = useSend();
  const [name, setName] = useState(""), [att, setAtt] = useState<"yes" | "maybe" | "no">("yes"), [guests, setGuests] = useState(1);
  if (done) return <div className="sheet pop mt-6 w-full max-w-md text-center" role="status"><p className="disp t-md">{t.sent}</p></div>;
  return (
    <form className="sheet mt-6 grid w-full max-w-md gap-4 no-print" onSubmit={(ev) => { ev.preventDefault(); if (!name.trim()) return setError(t.nameNeeded); void send({ kind: "rsvp", name: name.trim(), attending: att, guests: att === "no" ? 0 : guests }); }}>
      <div role="radiogroup" aria-label="RSVP" className="grid gap-2">{([["yes", t.coming], ["maybe", t.maybe], ["no", t.notComing]] as const).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={att === k} className="opt" onClick={() => setAtt(k)}>{l}</button>)}</div>
      <label><span className="mb-1 block font-bold">{t.yourName}</span><input className="cfield" maxLength={40} value={name} onChange={(ev) => setName(ev.target.value)} /></label>
      {att !== "no" && <label><span className="mb-1 block font-bold">{t.guests}</span><input className="cfield" type="number" inputMode="numeric" min={1} max={20} value={guests} onChange={(ev) => setGuests(Math.min(20, Math.max(1, Number(ev.target.value) || 1)))} /></label>}
      {error && <p role="alert" className="font-bold">{error}</p>}
      <button className="cbtn" disabled={busy}>{t.send}</button>
    </form>
  );
}

const MODES = { card: Card, letter: Letter, site: Site, proposal: Proposal, invite: Invite } as Record<string, (p: EngineProps) => React.ReactNode>;
export default function GreetingEngine(p: EngineProps) {
  const M = MODES[useLive().activity.mode] ?? Card;
  return <M {...p} />;
}
