"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Motif, activityVars } from "@/components/art/art";

const KINDS = [
  { key: "birthday-greeting", label: "Birthday", theme: "cute-cartoon", art: ["cake", "balloon", "gift"], front: "Someone is a year older", inside: (n: string) => `Happy birthday, ${n}!`, text: "May your cake be tall and your inbox be full of nice things." },
  { key: "thank-you-card", label: "Thank you", theme: "floral", art: ["flower", "bird", "sun"], front: "A small, sincere thing", inside: (n: string) => `Thank you, ${n}.`, text: "For the lift, the advice and pretending not to notice the crying." },
  { key: "love-greeting", label: "Love", theme: "pastel-romance", art: ["heart", "rose", "envelope"], front: "For your eyes only", inside: (n: string) => `It is you, ${n}.`, text: "It has been you for quite some time, actually." },
  { key: "congratulations-card", label: "Well done", theme: "retro", art: ["trophy", "star", "confetti"], front: "Drum roll, please", inside: (n: string) => `${n}, you did it!`, text: "We said you would. We would like that on record." },
] as const;

/** The product in one gesture: type a name and their card is already on the table. Tap it to open. */
export function Hero() {
  const router = useRouter();
  const [i, setI] = useState(0), [name, setName] = useState(""), [open, setOpen] = useState(false);
  const k = KINDS[i]!, who = name.trim() || "Rahul";
  const make = () => { try { if (name.trim()) sessionStorage.setItem("funora:to", name.trim()); } catch { /* storage unavailable */ } router.push(`/create/${k.key}`); };
  return (
    <section className="relative isolate overflow-hidden bg-[#c9ecff]">
      <svg className="absolute inset-0 -z-10 h-full w-full" viewBox="0 0 1200 640" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g style={{ mixBlendMode: "multiply" }}><path d="M860-60 1240 320 860 320Z" fill="#ffd36b" /><path d="M860-60 860 320 480 320Z" fill="#ff9dbf" /><path d="M480 320h380v380Z" fill="#7fd0f7" /><path d="M1240 320H860v380Z" fill="#8edcb4" /></g></svg>
      <div className="shell grid grid-cols-1 items-center gap-8 pb-14 pt-10 lg:grid-cols-[1.08fr_1fr] lg:gap-4 lg:pb-20 lg:pt-16">
        <div>
          <h1 className="text-(length:--text-hero) font-extrabold leading-[.93] tracking-[-0.03em]">Make Every Moment More Fun.</h1>
          <p className="mt-5 max-w-[34rem] text-lg sm:text-xl">Create beautiful greetings, fun quizzes, interactive games and unforgettable surprises. Share them with the people who matter.</p>
          <div className="mt-7 flex flex-wrap gap-3"><Link href="/create" className="btn btn-primary !min-h-[54px] !px-6 text-lg">Create something</Link><Link href="/explore" className="btn btn-quiet !min-h-[54px] !px-6 text-lg">Explore experiences</Link></div>
        </div>
        <div style={activityVars(k.theme)} className="mx-auto w-full max-w-[27rem]">
          <div className="[perspective:1400px]">
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close the card" : `Open the card for ${who}`} className="relative block aspect-[5/5.6] w-full rounded-[14px] text-left">
              <span className="absolute inset-0 flex flex-col items-center justify-center rounded-[14px] bg-[var(--surface)] p-7 text-center text-[var(--ink)]"><Motif name={k.art[1]} className="w-24" /><span className="mt-3 block break-words font-display text-[clamp(1.8rem,8vw,2.7rem)] font-extrabold leading-[1.02]" aria-live="polite">{k.inside(who)}</span><span className="mt-3 block text-lg">{k.text}</span></span>
              <span className="absolute inset-0 origin-left rounded-[14px] transition-transform duration-700 ease-[cubic-bezier(.3,.8,.3,1)] [transform-style:preserve-3d]" style={{ transform: open ? "rotateY(-152deg)" : "rotateY(-9deg)" }}>
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-hidden rounded-[14px] bg-[var(--a)] p-6 text-center text-[var(--on-a)] [backface-visibility:hidden]"><span className="absolute inset-3.5 rounded-lg border-2 border-dashed border-current opacity-60" /><span className="grid aspect-square w-[58%] place-items-center rounded-full bg-[var(--bg)]"><Motif name={k.art[0]} className="w-3/5" /></span><span className="font-display text-[1.7rem] font-bold leading-tight">{k.front}</span><span className="rounded-full bg-[var(--surface)] px-4 py-1 font-bold text-[var(--ink)]">Tap to open</span></span>
                <span className="absolute inset-0 rounded-[14px] bg-[var(--b)] [backface-visibility:hidden] [transform:rotateY(180deg)]" />
              </span>
            </button>
          </div>
          <form className="relative mt-5 rounded-[18px] bg-white p-3" onSubmit={(e) => { e.preventDefault(); make(); }}>
            <div className="mb-2.5 flex gap-1 overflow-x-auto" role="group" aria-label="Kind of card">{KINDS.map((x, j) => <button key={x.key} type="button" aria-pressed={i === j} onClick={() => setI(j)} className={`min-h-10 whitespace-nowrap rounded-xl px-3 font-bold ${i === j ? "bg-ink text-white" : "hover:bg-mist"}`}>{x.label}</button>)}</div>
            <div className="flex gap-2"><input className="field min-w-0" maxLength={24} placeholder="Type their name" aria-label="Who is it for?" value={name} onChange={(e) => { setName(e.target.value); setOpen(true); }} /><button className="btn btn-gold">Make it</button></div>
          </form>
        </div>
      </div>
    </section>
  );
}
