import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest { return { name: "Funora", short_name: "Funora", description: "Create. Share. Play. Connect.", start_url: "/", display: "standalone", background_color: "#ffffff", theme_color: "#d41c5f", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] }; }
