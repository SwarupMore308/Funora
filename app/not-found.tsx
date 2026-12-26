import type { Metadata } from "next";
import Link from "next/link";
import { Motif, activityVars } from "@/components/art/art";
export const metadata: Metadata = { title: "Page not found", robots: { index: false } };
export default function NotFound() { return <main className="grid min-h-dvh place-items-center p-6 text-center"><div style={activityVars("kite-day")}><Motif name="kite" className="mx-auto w-32" /><h1 className="mt-4 text-4xl">We could not find that page</h1><p className="mx-auto mt-2 max-w-md text-lg">The link may be old or mistyped. Search for what you wanted to make instead.</p><div className="mt-6 flex justify-center gap-3"><Link className="btn btn-primary" href="/explore">Explore everything</Link><Link className="btn btn-quiet" href="/">Home</Link></div></div></main>; }
