import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { MOTIFS } from "@/components/art/motifs";
import { CATEGORIES } from "@/content/categories";
import { THEMES } from "@/content/themes";
import { getActivity, getCelebration } from "@/content/registry";
import { getCatalog } from "@/lib/catalog";
import { onColor, resolveLook } from "@/lib/look";
import { getPublication } from "@/lib/publication";
import type { Palette } from "@/types";

const font = readFile(join(process.cwd(), "assets/fonts/baloo2-latin-700.ttf"));
const LATIN = /^[\u0000-\u024F\u2010-\u2026]+$/;
const art = (name: string, p: Palette) => `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${MOTIFS[name] ?? MOTIFS.star}</svg>`.replace(/var\(--(\w+)\)/g, (_, k: string) => ({ a: p.a, b: p.b, c: p.c, ink: p.ink, surface: p.surface })[k] ?? p.ink)).toString("base64")}`;

/** Sharing pictures for every page. The picture only ever contains the title a visitor would see. */
export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug"), path = req.nextUrl.searchParams.get("path") ?? "/";
  let title = "Make every moment more fun", sub = "Greetings, quizzes and games to share", palette = THEMES[0]!.palette, motifs = ["kite", "gift", "heart"], cache = "public, max-age=86400, s-maxage=604800";
  if (slug) {
    const pub = await getPublication(slug), a = pub && getActivity(pub.activityKey);
    if (!pub || !a) return new Response(null, { status: 404 });
    // The image renderer cannot join Devanagari letters correctly, so other scripts show the activity name instead.
    title = LATIN.test(pub.title) ? pub.title : a.name; sub = "Tap to open"; palette = resolveLook(pub.design, (await getCatalog()).themes).palette; motifs = a.motifs; cache = "public, max-age=600, s-maxage=600";
  } else {
    const [, cat, key] = path.split("/"), acts = (await getCatalog()).activities;
    const c = key ? getCelebration(key) : undefined, a = acts.find((x) => x.category === cat && x.slug === key), k = CATEGORIES.find((x) => x.key === cat);
    const hit = c ? { name: c.name, tag: c.greeting === c.name ? "" : "Greetings, cards and wishes", theme: c.theme, motifs: c.motifs } : a ? { name: a.name, tag: a.tagline, theme: a.theme, motifs: a.motifs } : k ? { name: k.headline, tag: k.short, theme: k.theme, motifs: k.motifs } : null;
    if (hit) { title = hit.name; sub = hit.tag; motifs = hit.motifs; palette = THEMES.find((t) => t.key === hit.theme)!.palette; }
  }
  const size = title.length > 60 ? 58 : title.length > 34 ? 72 : 92;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: `linear-gradient(120deg, ${palette.bg} 0 55%, ${palette.bg2} 55% 100%)`, fontFamily: "Baloo", padding: 56 }}>
      <div style={{ display: "flex", flex: 1, background: palette.surface, color: palette.ink, borderRadius: 36, padding: "46px 54px", alignItems: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, height: "100%", justifyContent: "space-between", paddingRight: 30 }}>
          <div style={{ display: "flex", flexDirection: "column" }}><div style={{ fontSize: size, lineHeight: 1.02, letterSpacing: -1 }}>{title.slice(0, 90)}</div><div style={{ fontSize: 34, marginTop: 18, color: palette.soft }}>{sub}</div></div>
          <div style={{ display: "flex", alignSelf: "flex-start", fontSize: 32, background: palette.a, color: onColor(palette.a), borderRadius: 16, padding: "6px 22px" }}>funora</div>
        </div>
        <div style={{ display: "flex", width: 340, height: 380, position: "relative" }}><img src={art(motifs[0]!, palette)} width={300} height={300} style={{ position: "absolute", left: 20, top: 0 }} /><img src={art(motifs[1] ?? motifs[0]!, palette)} width={130} height={130} style={{ position: "absolute", left: 0, bottom: 0 }} /><img src={art(motifs[2] ?? motifs[0]!, palette)} width={130} height={130} style={{ position: "absolute", right: 0, bottom: 0 }} /></div>
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: "Baloo", data: await font, weight: 700 }], headers: { "Cache-Control": cache } });
}
