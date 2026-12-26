import type { Metadata } from "next";
import { abs } from "@/lib/env";
export function meta({ title, description, path, index = true, image, absolute = false }: { title: string; description: string; path: string; index?: boolean; image?: string | null; absolute?: boolean }): Metadata {
  const images = [image ?? `/api/og?path=${encodeURIComponent(path)}`];
  return { title: absolute ? { absolute: title } : title, description, alternates: { canonical: abs(path) }, robots: index ? undefined : { index: false, follow: true }, openGraph: { title, description, url: abs(path), siteName: "Funora", type: "website", locale: "en_IN", images: images.map((url) => ({ url, width: 1200, height: 630 })) }, twitter: { card: "summary_large_image", title, description, images } };
}
