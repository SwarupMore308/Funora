import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getActivity } from "@/content/registry";
import { getCatalog } from "@/lib/catalog";
import { todayIST } from "@/lib/dates";
import { abs } from "@/lib/env";
import { resolveLook } from "@/lib/look";
import { getPublication, getPublicData } from "@/lib/publication";
import { LivePage } from "@/components/sharing/live-page";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const pub = await getPublication((await params).slug);
  if (!pub) return { title: "This page is not available", robots: { index: false } };
  const a = getActivity(pub.activityKey)!, url = abs(`/s/${pub.slug}`);
  const to = typeof pub.content.to === "string" && pub.content.to ? ` for ${pub.content.to}` : "";
  const description = `${a.name}${to}${pub.creator ? `, made by ${pub.creator}` : ""} on Funora. Tap to open.`;
  // The preview picture carries the title, so WhatsApp shows something personal before anyone taps.
  const image = abs(`/api/og?slug=${pub.slug}`);
  return { title: { absolute: pub.title }, description, alternates: { canonical: url }, robots: pub.visibility === "public" ? undefined : { index: false, follow: false, noarchive: true }, openGraph: { title: pub.title, description, url, siteName: "Funora", type: "website", images: [{ url: image, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image", title: pub.title, description, images: [image] } };
}
export default async function SharedPage({ params }: P) {
  const pub = await getPublication((await params).slug);
  if (!pub) notFound();
  const a = getActivity(pub.activityKey)!, [data, { themes }] = await Promise.all([getPublicData(pub), getCatalog()]);
  return <LivePage slug={pub.slug} title={pub.title} activity={{ key: a.key, name: a.name, engine: a.engine, mode: a.mode, motifs: a.motifs }} content={pub.content} design={pub.design} look={resolveLook(pub.design, themes)} lang={pub.language} today={todayIST()} data={data} />;
}
