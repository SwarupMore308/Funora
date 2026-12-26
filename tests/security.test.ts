/** Runs the real migrations in an in-process Postgres and tries to break the access rules. */
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { citext } from "@electric-sql/pglite/contrib/citext";
import { beforeAll, describe, expect, it } from "vitest";

const A = "00000000-0000-4000-8000-00000000000a", B = "00000000-0000-4000-8000-00000000000b", ADMIN = "00000000-0000-4000-8000-0000000000ad";
let db: PGlite;
const as = async <T = Record<string, unknown>>(who: string | null | "service", sql: string, args: unknown[] = []) => db.transaction(async (tx) => {
  await tx.exec(who === "service" ? "set local role service_role" : who ? "set local role authenticated" : "set local role anon");
  await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(who && who !== "service" ? { sub: who, role: "authenticated" } : {})]);
  return (await tx.query<T>(sql, args)).rows;
});
const publish = (who: string, id: string, o: { answers?: object; vis?: string; exp?: string | null; slug?: string; snap?: object } = {}) => as<{ s: string }>(who, "select public.publish_creation($1,$2,$3,$4,$5,$6) s", [id, o.slug ?? `page-${id.slice(0, 8)}`, JSON.stringify(o.snap ?? { content: { headline: "Hi" } }), JSON.stringify(o.answers ?? {}), o.vis ?? "unlisted", o.exp ?? null]);
const make = async (who: string, key = "birthday-greeting") => (await as<{ id: string }>(who, "insert into public.creations (owner_id, activity_key, title, content) values ($1,$2,'T','{\"headline\":\"draft\"}') returning id", [who, key]))[0]!.id;

beforeAll(async () => {
  db = new PGlite({ extensions: { citext } });
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create schema extensions; create schema storage;
    grant usage on schema public, auth, extensions, storage to anon, authenticated, service_role;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text); alter table storage.objects enable row level security; grant all on storage.objects to authenticated, anon;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;`);
  for (const f of readdirSync("supabase/migrations").sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  const seed = readFileSync("supabase/seed.sql", "utf8"); await db.exec(seed); await db.exec(seed); // running it twice must be safe
  await db.query("insert into auth.users (id, raw_user_meta_data) values ($1,'{\"display_name\":\"Asha\"}'),($2,'{}'),($3,'{}')", [A, B, ADMIN]);
  await db.query("insert into public.admin_roles (user_id) values ($1)", [ADMIN]);
});

describe("accounts", () => {
  it("creates a profile on sign-up and shows it only to its owner", async () => { expect(await as(A, "select display_name from public.profiles")).toEqual([{ display_name: "Asha" }]); await expect(as(null, "select * from public.profiles")).rejects.toThrow(/permission denied/); });
  it("stops users making themselves administrators", async () => { await expect(as(A, "insert into public.admin_roles (user_id) values ($1)", [A])).rejects.toThrow(); await expect(as(A, "select public.set_user_admin($1, true)", [A])).rejects.toThrow(/forbidden/); expect(await as(A, "select public.is_admin() x")).toEqual([{ x: false }]); });
  it("stops users lifting their own suspension", async () => { await expect(as(A, "update public.profiles set is_suspended = false where id = $1", [A])).rejects.toThrow(/permission denied/); });
  it("stops users editing someone else's profile", async () => { expect(await as(A, "update public.profiles set display_name = 'x' where id = $1 returning id", [B])).toEqual([]); });
});
describe("creations", () => {
  it("keeps drafts private from everyone, administrators included", async () => { const id = await make(A); expect(await as(B, "select id from public.creations where id=$1", [id])).toEqual([]); expect(await as(ADMIN, "select id from public.creations where id=$1", [id])).toEqual([]); await expect(as(null, "select id from public.creations")).rejects.toThrow(/permission denied/); expect(await as(B, "delete from public.creations where id=$1 returning id", [id])).toEqual([]); });
  it("refuses to create or publish as someone else", async () => { await expect(as(B, "insert into public.creations (owner_id, activity_key) values ($1,'birthday-greeting')", [A])).rejects.toThrow(/row-level security/); const id = await make(A); await expect(publish(B, id)).rejects.toThrow(/not_found/); await expect(as(A, "update public.creations set owner_id=$1 where id=$2", [B, id])).rejects.toThrow(/permission denied/); });
  it("lists only live public pages, and never exposes unlisted ones", async () => {
    const pub = await make(A), un = await make(A), old = await make(A);
    await publish(A, pub, { vis: "public" }); await publish(A, un); await publish(A, old, { vis: "public", exp: "2020-01-01" });
    const seen = (await as<{ creation_id: string }>(null, "select creation_id from public.creation_publications")).map((r) => r.creation_id);
    expect(seen).toContain(pub); expect(seen).not.toContain(un); expect(seen).not.toContain(old);
    expect((await as<{ p: object | null }>("service", "select public.get_live_publication($1) p", [`page-${un.slice(0, 8)}`]))[0]!.p).toBeTruthy();
    expect((await as<{ p: object | null }>("service", "select public.get_live_publication($1) p", [`page-${old.slice(0, 8)}`]))[0]!.p).toBeNull();
    await as(A, "select public.unpublish_creation($1)", [pub]);
    expect((await as<{ creation_id: string }>(null, "select creation_id from public.creation_publications")).map((r) => r.creation_id)).not.toContain(pub);
  });
  it("keeps the same address when republished", async () => { const id = await make(A); await publish(A, id, { slug: "first-address" }); expect((await publish(A, id, { slug: "second-address" }))[0]!.s).toBe("first-address"); });
  it("hides quiz answers even from the quiz's own page data", async () => { const id = await make(A, "friendship-quiz"); await publish(A, id, { vis: "public", answers: { answers: { q1: "o2" } } }); await expect(as(null, "select * from public.publication_secrets")).rejects.toThrow(/permission denied/); await expect(as(B, "select * from public.publication_secrets")).rejects.toThrow(/permission denied/); });
  it("rejects direct writes to published pages", async () => { await expect(as(A, "update public.creation_publications set moderation_status='ok'")).rejects.toThrow(/permission denied/); });
  it("enforces the creation limit", async () => { await db.query("insert into public.creations (owner_id, activity_key) select $1, 'birthday-greeting' from generate_series(1, 200 - (select count(*)::int from public.creations where owner_id=$1))", [B]); await expect(make(B)).rejects.toThrow(/creation_limit_reached/); });
});
describe("moderation", () => {
  it("a taken-down page stays down when republished", async () => {
    const id = await make(A); await publish(A, id, { slug: "bad-page-1" });
    const pid = (await as<{ id: string }>(ADMIN, "select id from public.creation_publications where slug='bad-page-1'"))[0]!.id;
    await expect(as(A, "select public.moderate_publication($1,'ok')", [pid])).rejects.toThrow(/forbidden/);
    await as(ADMIN, "select public.moderate_publication($1,'blocked')", [pid]); await publish(A, id, { slug: "bad-page-1" });
    expect((await as<{ p: unknown }>("service", "select public.get_live_publication('bad-page-1') p"))[0]!.p).toBeNull();
  });
  it("suspending someone takes their pages offline and stops new ones", async () => {
    const C = "00000000-0000-4000-8000-00000000000c"; await db.query("insert into auth.users (id) values ($1)", [C]);
    const id = await make(C); await publish(C, id, { slug: "page-of-c" }); await as(ADMIN, "select public.set_user_suspended($1,true)", [C]);
    expect((await as<{ p: unknown }>("service", "select public.get_live_publication('page-of-c') p"))[0]!.p).toBeNull(); await expect(make(C)).rejects.toThrow(/account_suspended/); await expect(publish(C, id)).rejects.toThrow(/account_suspended/);
  });
  it("shows reports and contact messages to administrators only", async () => { await db.exec("insert into public.reports (slug, reason) values ('x','spam')"); expect(await as(A, "select * from public.reports")).toEqual([]); expect((await as(ADMIN, "select * from public.reports")).length).toBe(1); await expect(as(null, "select * from public.reports")).rejects.toThrow(/permission denied/); });
  it("lets only administrators change the catalogue", async () => { expect(await as(A, "update public.activities set is_featured=true returning key")).toEqual([]); await expect(as(A, "insert into public.festival_events (festival_key, starts_on) values ('diwali','2030-01-01')")).rejects.toThrow(/row-level security/); expect((await as(ADMIN, "update public.activities set is_featured=true where key='birthday-greeting' returning key")).length).toBe(1); expect((await as(null, "select key from public.activities")).length).toBeGreaterThan(200); });
});
describe("responses", () => {
  const send = (id: string, token: string, mode: string, payload: object, kind = "vote", score: number | null = null) => as("service", "select public.submit_response($1,$2,$3,'Isha',$4,$5,5,'visible',$6)", [id, token, kind, JSON.stringify(payload), score, mode]);
  it("cannot be written, forged or read by visitors or strangers", async () => { const id = await make(A, "group-polls"); await publish(A, id); await expect(as(null, "select public.submit_response($1,'t','vote','x','{}',99,99,'visible','append')", [id])).rejects.toThrow(/permission denied/); await expect(as(null, "insert into public.creation_responses (creation_id, kind) values ($1,'vote')", [id])).rejects.toThrow(/permission denied/); await send(id, "t1", "replace", { choices: { q: ["a"] } }); expect((await as(A, "select id from public.creation_responses where creation_id=$1", [id])).length).toBe(1); expect(await as(B, "select id from public.creation_responses where creation_id=$1", [id])).toEqual([]); await expect(as(A, "update public.creation_responses set score = 100 where creation_id=$1", [id])).rejects.toThrow(/permission denied/); });
  it("counts one vote per device and lets it change", async () => { const id = await make(A, "group-polls"); await publish(A, id); await send(id, "t1", "replace", { choices: { q: ["a"] } }); await send(id, "t1", "replace", { choices: { q: ["b"] } }); await send(id, "t2", "replace", { choices: { q: ["b"] } }); expect(await as("service", "select option, votes::int from public.response_tally($1)", [id])).toEqual([{ option: "b", votes: 2 }]); });
  it("allows one quiz attempt, and ranks the best score per person", async () => { const id = await make(A, "friendship-quiz"); await publish(A, id); await send(id, "t1", "once", {}, "quiz", 3); await expect(send(id, "t1", "once", {}, "quiz", 5)).rejects.toThrow(/already_responded/); await send(id, "t2", "append", {}, "quiz", 1); await send(id, "t2", "append", {}, "quiz", 4); expect(await as("service", "select score from public.quiz_leaderboard($1)", [id])).toEqual([{ score: 4 }, { score: 3 }]); });
  it("refuses answers to drafts", async () => { await expect(send(await make(A), "t", "append", {})).rejects.toThrow(/not_live/); });
});
describe("photos", () => {
  const asset = (who: string, owner: string, creation: string | null) => as<{ id: string }>(who, "insert into public.creation_assets (owner_id, creation_id, path, mime_type, size_bytes) values ($1::uuid,$2,$1::uuid::text || '/' || gen_random_uuid() || '.webp','image/webp',10) returning id", [owner, creation]);
  const open = async (id: string, viewer: string | null) => (await as<{ p: string | null }>("service", "select public.resolve_asset($1,$2) p", [id, viewer]))[0]!.p;
  it("open for others only once they are on a live page", async () => { const c = await make(A), id = (await asset(A, A, c))[0]!.id; expect(await open(id, A)).toBeTruthy(); expect(await open(id, null)).toBeNull(); expect(await open(id, B)).toBeNull(); await publish(A, c, { snap: { content: { photo: `asset:${id}` } } }); expect(await open(id, null)).toBeTruthy(); await as(A, "select public.unpublish_creation($1)", [c]); expect(await open(id, null)).toBeNull(); });
  it("cannot be filed under another person", async () => { await expect(asset(B, A, null)).rejects.toThrow(/row-level security/); await expect(as(B, "insert into storage.objects (bucket_id, name) values ('creation-assets', $1)", [`${A}/x.webp`])).rejects.toThrow(/row-level security/); expect((await as(B, "insert into storage.objects (bucket_id, name) values ('creation-assets', $1) returning id", [`${B}/x.webp`])).length).toBe(1); expect(await as(A, "select id from storage.objects")).toEqual([]); });
});
describe("limits and counters", () => {
  it("rate limits by key", async () => { const hit = async () => (await as<{ ok: boolean }>("service", "select public.hit_rate_limit('k',2,60) ok"))[0]!.ok; expect([await hit(), await hit(), await hit()]).toEqual([true, true, false]); await expect(as(null, "select public.hit_rate_limit('k',2,60)")).rejects.toThrow(/permission denied/); });
  it("adds up daily totals", async () => { await as("service", "select public.track_event('share','birthday-greeting')"); await as("service", "select public.track_event('share','birthday-greeting')"); expect(await as(ADMIN, "select total from public.analytics_daily where event='share' and creation_id is null")).toEqual([{ total: 2 }]); expect(await as(A, "select total from public.analytics_daily where creation_id is null")).toEqual([]); await expect(as(A, "select public.admin_stats()")).rejects.toThrow(/forbidden/); });
  it("removes everything when an account is deleted", async () => { await db.query("delete from auth.users where id=$1", [A]); expect((await db.query("select 1 from public.creations where owner_id=$1", [A])).rows).toEqual([]); expect((await db.query("select 1 from public.profiles where id=$1", [A])).rows).toEqual([]); });
});
