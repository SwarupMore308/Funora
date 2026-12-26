"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Compass, Home, Menu, PartyPopper, Plus, Search, UserRound, X } from "lucide-react";
import { Logo, Motif, activityVars } from "@/components/art/art";
import type { Category } from "@/content/categories";

const signedInHint = () => document.cookie.split("; ").includes("fn_auth=1");
export function Header({ categories }: { categories: Pick<Category, "key" | "name" | "short" | "motifs" | "theme">[] }) {
  const path = usePathname(), [open, setOpen] = useState(false), [signedIn, setSignedIn] = useState(false);
  useEffect(() => { setOpen(false); setSignedIn(signedInHint()); }, [path]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);
  const on = (p: string) => (p === "/" ? path === "/" : path.startsWith(p));
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      <header className="sticky top-0 z-40 border-b-2 border-line bg-white no-print">
        <div className="shell flex h-16 items-center gap-4">
          <Link href="/" className="flex items-center gap-2 font-display text-[1.7rem] font-extrabold tracking-tight" aria-label="Funora home"><Logo className="h-9 w-8" />funora</Link>
          <nav aria-label="Main" className="ml-3 hidden flex-1 items-center gap-0.5 lg:flex">{categories.map((c) => <Link key={c.key} href={`/${c.key}`} aria-current={on(`/${c.key}`) ? "page" : undefined} className={`rounded-xl px-2.5 py-2 font-medium hover:bg-mist ${on(`/${c.key}`) ? "bg-pink-soft font-bold" : ""}`}>{c.name}</Link>)}</nav>
          <div className="ml-auto flex items-center gap-2"><Link href="/explore" aria-label="Search" className="grid size-11 place-items-center rounded-xl hover:bg-mist"><Search size={21} /></Link><Link href={signedIn ? "/dashboard" : "/login"} className="btn btn-quiet btn-sm hidden sm:inline-flex">{signedIn ? "Dashboard" : "Sign in"}</Link><button type="button" className="grid size-11 place-items-center rounded-xl hover:bg-mist lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button></div>
        </div>
      </header>
      {open && <nav id="menu" aria-label="All sections" className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-white pb-28 lg:hidden"><ul className="shell grid gap-2 py-4">{categories.map((c) => <li key={c.key}><Link href={`/${c.key}`} className="flex items-center gap-4 rounded-2xl p-3" style={{ ...activityVars(c.theme), background: "var(--bg)", color: "var(--ink)" }}><Motif name={c.motifs[0]!} className="w-14" /><span><span className="block font-display text-xl font-bold leading-tight">{c.name}</span><span>{c.short}</span></span></Link></li>)}<li className="mt-2 grid grid-cols-2 gap-2"><Link href="/trending" className="btn btn-quiet">Trending</Link><Link href={signedIn ? "/dashboard" : "/login"} className="btn btn-quiet">{signedIn ? "Dashboard" : "Sign in"}</Link></li></ul></nav>}
      <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-white pb-[env(safe-area-inset-bottom)] sm:hidden no-print"><ul className="grid grid-cols-5">{([["/", "Home", Home], ["/explore", "Explore", Compass], ["/create", "Create", Plus], ["/festivals", "Festivals", PartyPopper], [signedIn ? "/dashboard" : "/login", signedIn ? "You" : "Sign in", UserRound]] as const).map(([h, l, I]) => <li key={l}><Link href={h} aria-current={on(h) ? "page" : undefined} className={`grid min-h-14 place-items-center content-center gap-0.5 text-[.8rem] font-bold ${on(h) ? "text-pink-dark" : ""}`}>{l === "Create" ? <span className="grid size-8 place-items-center rounded-xl bg-pink text-white"><I size={20} /></span> : <I size={22} />}{l}</Link></li>)}</ul></nav>
    </>
  );
}
