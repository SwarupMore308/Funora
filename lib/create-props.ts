import "server-only";
import { EXPORTABLE } from "@/engines/fields";
import { activityPath, getActivity, getCelebration, isReflective } from "@/content/registry";
import { findByKey, getCatalog } from "@/lib/catalog";
import { cleanContent, cleanDesign, cleanSettings, defaultDesign } from "@/lib/content";
import { todayIST } from "@/lib/dates";
import { getUser, userClient } from "@/lib/supabase/server";
import type { EditorProps } from "@/components/editor/editor";

export async function editorProps(key: string, id?: string): Promise<EditorProps | null> {
  const a = await findByKey(key);
  if (!a || (!a.enabled && !id)) return null;
  const [user, cat] = await Promise.all([getUser(), getCatalog()]);
  const blank = { content: cleanContent(a.engine, a.mode, a.defaults), design: defaultDesign(a), settings: cleanSettings({}) };
  let initial = blank, publishedSlug: string | null = null;
  if (id) {
    if (!user || !/^[0-9a-f-]{36}$/.test(id)) return null;
    const { data } = await (await userClient()).from("creations").select("content,design,settings,activity_key,creation_publications(slug,status)").eq("id", id).eq("activity_key", a.key).maybeSingle();
    if (!data) return null;
    initial = { content: cleanContent(a.engine, a.mode, data.content), design: cleanDesign(data.design), settings: cleanSettings(data.settings) };
    const pub = (Array.isArray(data.creation_publications) ? data.creation_publications[0] : data.creation_publications) as { slug: string; status: string } | null | undefined;
    publishedSlug = pub?.status === "published" ? pub.slug : null;
  }
  const c = a.celebration ? getCelebration(a.celebration) : undefined;
  return {
    activity: { key: a.key, name: a.name, engine: a.engine, mode: a.mode, motifs: a.motifs, theme: a.theme, slug: a.slug, category: a.category, celebration: a.celebration },
    initial, blank, id: id ?? null, publishedSlug, signedIn: !!user, themes: cat.themes, templates: cat.templates.filter((t) => t.activityKey === a.key).map(({ id: tid, name, content, design }) => ({ id: tid, name, content, design })),
    ideas: c ? [...new Set([...c.messages, ...(c.native_messages ?? []).map((m) => m.text), ...cat.messages.filter((m) => m.festival === c.key).map((m) => m.message)])] : [],
    reflective: isReflective(getActivity(a.key)!), backHref: id ? "/dashboard/creations" : activityPath(a), today: todayIST(), exportable: EXPORTABLE.has(`${a.engine}:${a.mode}`),
  };
}
