import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { userClient, requireUser } from "@/lib/supabase/server";
import { editorProps } from "@/lib/create-props";
import { PreviewShell } from "@/components/sharing/preview-shell";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/preview/${id}`);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data } = await (await userClient()).from("creations").select("activity_key").eq("id", id).maybeSingle();
  const p = data && (await editorProps(data.activity_key, id));
  if (!p) notFound();
  return <PreviewShell id={id} activity={p.activity} content={p.initial.content} design={p.initial.design} language={p.initial.settings.language} themes={p.themes} today={p.today} slug={p.publishedSlug} exportable={p.exportable} />;
}
