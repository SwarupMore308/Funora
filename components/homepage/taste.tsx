"use client";
import Link from "next/link";
import { useState } from "react";
const PAIRS = [["Always be ten minutes late", "Always be an hour early"], ["Have spaghetti for hair", "Sweat mango juice"], ["Have a pause button", "Have a rewind button"], ["Honk when you laugh", "Squeak when you walk"]] as const;
/** A real round of Would You Rather, playable on the homepage. */
export function TasteGame() {
  const [i, setI] = useState(0), [n, setN] = useState(0);
  const pair = PAIRS[i % PAIRS.length]!;
  return <div className="rounded-[26px] bg-[#1b0b3b] p-5 text-white sm:p-7"><h3 className="text-2xl">Would you rather…</h3><div key={i} className="pop mt-4 grid gap-3 sm:grid-cols-2">{pair.map((x, j) => <button key={x} type="button" onClick={() => { setI(i + 1); setN(n + 1); }} className="grid min-h-36 place-items-center rounded-[20px] p-5 text-center font-display text-[1.45rem] font-bold leading-tight text-ink active:scale-[.97]" style={{ background: j ? "#3DE8FF" : "#FFE14A" }}>{x}</button>)}</div><p className="mt-4 min-h-7" role="status">{n === 0 ? "Pick one. There is no third option." : n < 3 ? "No going back now." : <>You are clearly enjoying this. <Link className="font-bold underline" href="/games/would-you-rather">Play the whole game</Link></>}</p></div>;
}
