import type { MetadataRoute } from "next";
import { abs } from "@/lib/env";
/** /s/ and filtered searches stay crawlable so that robots can read their noindex tag. */
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: "*", allow: ["/", "/api/og"], disallow: ["/dashboard", "/admin", "/preview/", "/api/", "/auth/"] }, sitemap: abs("/sitemap.xml") }; }
