import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Editor } from "@/components/editor/editor";
import { findByKey } from "@/lib/catalog";
import { editorProps } from "@/lib/create-props";
import { getUser } from "@/lib/supabase/server";
type P = { params: Promise<{ activity: string }>; searchParams: Promise<{ id?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const a = await findByKey((await params).activity); return { title: a ? `Make: ${a.name}` : "Page not found", robots: { index: false, follow: false } }; }
export default async function CreatePage({ params, searchParams }: P) {
  const { activity } = await params, { id } = await searchParams;
  if (id && !(await getUser())) redirect(`/login?next=${encodeURIComponent(`/create/${activity}?id=${id}`)}`);
  const props = await editorProps(activity, id);
  if (!props) notFound();
  // No key on purpose: the first save adds ?id= to the address, and a new key would reset the open editor.
  return <Editor {...props} />;
}
