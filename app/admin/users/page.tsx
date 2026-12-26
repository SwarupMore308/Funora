import type { Metadata } from "next";
import { Switch } from "@/components/dashboard/admin-ui";
import { Pager } from "@/components/dashboard/pager";
import { requireAdmin } from "@/lib/admin";
import { getUser, serviceClient } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Users" };
const SIZE = 50;
export default async function Users({ searchParams }: { searchParams: Promise<{ page?: string; q?: string }> }) {
  const db = await requireAdmin(), me = await getUser(), s = await searchParams, page = Math.max(1, Number(s.page) || 1), q = (s.q ?? "").replace(/[%_,()]/g, "").slice(0, 40);
  let query = db.from("profiles").select("id,display_name,username,is_suspended,created_at", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1);
  if (q) query = query.ilike("display_name", `%${q}%`);
  const [{ data, count }, { data: admins }] = await Promise.all([query, db.from("admin_roles").select("user_id")]);
  // Emails live with the sign-in provider, so they need the server key. This page has already checked the role.
  const emails = new Map(await Promise.all((data ?? []).map(async (u) => [u.id, (await serviceClient().auth.admin.getUserById(u.id)).data.user?.email ?? ""] as const)));
  const isAdm = new Set((admins ?? []).map((a) => a.user_id));
  return <><h1 className="text-4xl font-extrabold">Users</h1><form className="mt-5 flex max-w-md gap-2"><input name="q" defaultValue={q} className="field" placeholder="Search by name" aria-label="Search by name" /><button className="btn btn-quiet">Search</button></form><div className="mt-6 overflow-x-auto"><table className="w-full min-w-[640px] text-left"><thead><tr className="border-b-2 border-line">{["Name", "Email", "Joined", "Administrator", "Suspended"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead><tbody>{(data ?? []).map((u) => <tr key={u.id} className="border-b border-line"><td className="p-2 font-bold">{u.display_name}{u.username && <span className="font-normal text-muted"> @{u.username}</span>}</td><td className="p-2">{emails.get(u.id)}</td><td className="p-2">{new Date(u.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}</td>{u.id === me?.id ? <td className="p-2" colSpan={2}>This is you</td> : <><td className="p-2"><Switch on={isAdm.has(u.id)} label={`${u.display_name}: administrator`} action={{ fn: "admin", id: u.id }} /></td><td className="p-2"><Switch on={u.is_suspended} label={`${u.display_name}: suspended`} action={{ fn: "suspend", id: u.id }} /></td></>}</tr>)}</tbody></table></div><Pager page={page} total={count ?? 0} size={SIZE} href={(p) => `?q=${encodeURIComponent(q)}&page=${p}`} /></>;
}
