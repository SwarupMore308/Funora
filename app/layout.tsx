import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ui";
import { SITE_URL } from "@/lib/env";
export const metadata: Metadata = { metadataBase: new URL(SITE_URL), title: { default: "Funora: greetings, quizzes and games you can share", template: "%s | Funora" }, description: "Create beautiful greetings, fun quizzes, interactive games and surprises, then share them with a link.", applicationName: "Funora", formatDetection: { telephone: false } };
export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en-IN"><body><ToastProvider>{children}</ToastProvider></body></html>; }
