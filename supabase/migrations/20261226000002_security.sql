-- Row Level Security, grants and privileged functions.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_roles where user_id = (select auth.uid()));
$$;

create or replace function public.publication_is_live(p public.creation_publications) returns boolean
language sql stable security definer set search_path = '' as $$
  select p.status = 'published' and p.moderation_status = 'ok'
    and (p.expires_at is null or p.expires_at > now())
    and not exists (select 1 from public.profiles pr where pr.id = p.owner_id and pr.is_suspended);
$$;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- Profiles: owners read and edit their own; is_suspended is not grantable to users.
grant select on public.profiles to authenticated;
grant update (display_name, username, avatar_path, preferred_language, privacy) on public.profiles to authenticated;
create policy "own profile or admin reads" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "own profile updates" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Admin roles: nobody can write through the API. See grant_admin() below.
grant select on public.admin_roles to authenticated;
create policy "own role or admin reads" on public.admin_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Catalogue and festival content: world-readable, admin-writable.
do $$
declare t text;
begin
  foreach t in array array['categories','activities','themes','activity_templates','festival_events','festival_templates'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "anyone reads" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "admin inserts" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "admin updates" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "admin deletes" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

-- Creations: strictly the owner's. Admins moderate the published snapshot, never drafts.
grant select, insert, delete on public.creations to authenticated;
grant update (title, content, design, settings) on public.creations to authenticated;
create policy "owner reads" on public.creations for select to authenticated using (owner_id = (select auth.uid()));
create policy "owner inserts" on public.creations for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "owner updates" on public.creations for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "owner deletes" on public.creations for delete to authenticated using (owner_id = (select auth.uid()));

-- Publications: written only through publish_creation()/unpublish_creation()/moderate_publication().
grant select on public.creation_publications to anon, authenticated;
create policy "public reads live public pages" on public.creation_publications for select to anon, authenticated
  using (visibility = 'public' and public.publication_is_live(creation_publications));
create policy "owner or admin reads" on public.creation_publications for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));

-- publication_secrets has RLS on and no policy or grant: only the server can read answers.

grant select, insert, delete on public.creation_assets to authenticated;
create policy "owner reads" on public.creation_assets for select to authenticated using (owner_id = (select auth.uid()));
create policy "owner inserts" on public.creation_assets for insert to authenticated
  with check (owner_id = (select auth.uid())
    and split_part(path, '/', 1) = (select auth.uid())::text
    and (creation_id is null or exists (select 1 from public.creations c where c.id = creation_id and c.owner_id = (select auth.uid()))));
create policy "owner deletes" on public.creation_assets for delete to authenticated using (owner_id = (select auth.uid()));

-- Responses: creators read, moderate and delete what their own creations received.
grant select, delete on public.creation_responses to authenticated;
grant update (status, owner_reply) on public.creation_responses to authenticated;
create policy "creator reads" on public.creation_responses for select to authenticated
  using (exists (select 1 from public.creations c where c.id = creation_id and c.owner_id = (select auth.uid())));
create policy "creator updates" on public.creation_responses for update to authenticated
  using (exists (select 1 from public.creations c where c.id = creation_id and c.owner_id = (select auth.uid())));
create policy "creator deletes" on public.creation_responses for delete to authenticated
  using (exists (select 1 from public.creations c where c.id = creation_id and c.owner_id = (select auth.uid())));
-- creation_participants: server only (holds hashed device tokens).

grant select, insert, delete on public.favorites to authenticated;
create policy "own favorites" on public.favorites for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select on public.reports to authenticated;
grant update (status, resolved_by) on public.reports to authenticated;
create policy "admin reads" on public.reports for select to authenticated using ((select public.is_admin()));
create policy "admin updates" on public.reports for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant select, delete on public.contact_messages to authenticated;
grant update (is_handled) on public.contact_messages to authenticated;
create policy "admin reads" on public.contact_messages for select to authenticated using ((select public.is_admin()));
create policy "admin updates" on public.contact_messages for update to authenticated using ((select public.is_admin()));
create policy "admin deletes" on public.contact_messages for delete to authenticated using ((select public.is_admin()));

grant select on public.analytics_daily to authenticated;
create policy "own stats or admin" on public.analytics_daily for select to authenticated
  using ((select public.is_admin()) or exists (select 1 from public.creations c where c.id = creation_id and c.owner_id = (select auth.uid())));

-- Privileged operations ------------------------------------------------------
create or replace function public.publish_creation(
  p_creation_id uuid, p_slug text, p_snapshot jsonb, p_answers jsonb,
  p_visibility text default 'unlisted', p_expires_at timestamptz default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare c public.creations; pub_id uuid; final_slug text;
begin
  select * into c from public.creations where id = p_creation_id and owner_id = (select auth.uid());
  if c.id is null then raise exception 'not_found'; end if;
  if (select is_suspended from public.profiles where id = c.owner_id) then raise exception 'account_suspended'; end if;
  -- The slug is fixed by the first publish so links already shared keep working,
  -- and moderation_status is never touched here, so republishing cannot undo a block.
  insert into public.creation_publications as cp (creation_id, owner_id, activity_key, slug, title, snapshot, visibility, expires_at)
  values (c.id, c.owner_id, c.activity_key, p_slug, c.title, p_snapshot, p_visibility, p_expires_at)
  on conflict (creation_id) do update set title = excluded.title, snapshot = excluded.snapshot, status = 'published',
    visibility = excluded.visibility, expires_at = excluded.expires_at
  returning cp.id, cp.slug into pub_id, final_slug;
  insert into public.publication_secrets (publication_id, answers) values (pub_id, coalesce(p_answers, '{}'::jsonb))
  on conflict (publication_id) do update set answers = excluded.answers;
  return final_slug;
end $$;

create or replace function public.unpublish_creation(p_creation_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.creation_publications set status = 'unpublished'
  where creation_id = p_creation_id and owner_id = (select auth.uid());
  if not found then raise exception 'not_found'; end if;
end $$;

create or replace function public.moderate_publication(p_publication_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.creation_publications set moderation_status = p_status where id = p_publication_id;
end $$;

create or replace function public.set_user_suspended(p_user_id uuid, p_suspended boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_user_id = (select auth.uid()) then raise exception 'cannot_change_self'; end if;
  update public.profiles set is_suspended = p_suspended where id = p_user_id;
end $$;

create or replace function public.set_user_admin(p_user_id uuid, p_admin boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_user_id = (select auth.uid()) then raise exception 'cannot_change_self'; end if;
  if p_admin then
    insert into public.admin_roles (user_id, granted_by) values (p_user_id, (select auth.uid())) on conflict do nothing;
  else
    delete from public.admin_roles where user_id = p_user_id;
  end if;
end $$;

-- Server-only functions (service role) ---------------------------------------
create or replace function public.get_live_publication(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'creation_id', p.creation_id, 'owner_id', p.owner_id, 'activity_key', p.activity_key, 'slug', p.slug,
    'title', p.title, 'snapshot', p.snapshot, 'visibility', p.visibility, 'expires_at', p.expires_at,
    'creator_name', case when coalesce((pr.privacy ->> 'showName')::boolean, true) then pr.display_name end)
  from public.creation_publications p join public.profiles pr on pr.id = p.owner_id
  where p.slug = p_slug and public.publication_is_live(p);
$$;

-- A photo opens for its owner, or for anyone once it appears in a live page.
create or replace function public.resolve_asset(p_asset_id uuid, p_viewer uuid) returns text
language sql stable security definer set search_path = '' as $$
  select a.path from public.creation_assets a
  where a.id = p_asset_id and (a.owner_id = p_viewer or exists (
    select 1 from public.creation_publications p
    where p.owner_id = a.owner_id and public.publication_is_live(p) and position(a.id::text in p.snapshot::text) > 0));
$$;

create or replace function public.hit_rate_limit(p_key text, p_max int, p_window_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if random() < 0.01 then delete from public.rate_limits where window_start < now() - interval '2 days'; end if;
  insert into public.rate_limits as r (key) values (p_key)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into n;
  return n <= p_max;
end $$;

create or replace function public.track_event(p_event text, p_activity_key text, p_creation_id uuid default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.analytics_daily as a (event, activity_key, creation_id, total) values (p_event, p_activity_key, p_creation_id, 1)
  on conflict (day, event, activity_key, creation_id) do update set total = a.total + 1;
$$;

-- p_mode: 'once' rejects a second answer from the same device, 'replace' overwrites it, 'append' always adds.
create or replace function public.submit_response(
  p_creation_id uuid, p_token_hash text, p_kind text, p_name text, p_payload jsonb,
  p_score int, p_max_score int, p_status text, p_mode text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare part_id uuid; existing uuid; rid uuid;
begin
  if not exists (select 1 from public.creation_publications p where p.creation_id = p_creation_id and public.publication_is_live(p)) then
    raise exception 'not_live';
  end if;
  if (select count(*) from public.creation_responses where creation_id = p_creation_id) >= 5000 then raise exception 'response_limit_reached'; end if;
  insert into public.creation_participants as cp (creation_id, token_hash, display_name) values (p_creation_id, p_token_hash, p_name)
  on conflict (creation_id, token_hash) do update set display_name = case when excluded.display_name = '' then cp.display_name else excluded.display_name end
  returning id into part_id;
  if p_mode <> 'append' then
    select id into existing from public.creation_responses where creation_id = p_creation_id and participant_id = part_id and kind = p_kind limit 1;
    if existing is not null and p_mode = 'once' then raise exception 'already_responded'; end if;
    if existing is not null then
      update public.creation_responses set payload = p_payload, display_name = p_name, score = p_score, max_score = p_max_score, status = p_status
      where id = existing;
      return existing;
    end if;
  end if;
  insert into public.creation_responses (creation_id, participant_id, kind, display_name, payload, score, max_score, status)
  values (p_creation_id, part_id, p_kind, p_name, p_payload, p_score, p_max_score, p_status) returning id into rid;
  return rid;
end $$;

-- Votes are stored as {"choices": {"<question>": ["<option>", ...]}}
create or replace function public.response_tally(p_creation_id uuid) returns table (question text, option text, votes bigint)
language sql stable security definer set search_path = '' as $$
  select q.key, o.value, count(*) from public.creation_responses r
  cross join lateral jsonb_each(r.payload -> 'choices') q
  cross join lateral jsonb_array_elements_text(q.value) o
  where r.creation_id = p_creation_id and r.kind = 'vote' and r.status = 'visible' group by 1, 2;
$$;

create or replace function public.quiz_leaderboard(p_creation_id uuid, p_limit int default 20)
returns table (display_name text, score int, max_score int)
language sql stable security definer set search_path = '' as $$
  select display_name, score, max_score from (
    select distinct on (participant_id) participant_id, r.display_name, r.score, r.max_score, r.created_at
    from public.creation_responses r where creation_id = p_creation_id and kind = 'quiz' and status = 'visible' and r.score is not null
    order by participant_id, r.score desc, r.created_at) best
  order by score desc, created_at limit p_limit;
$$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'creations', (select count(*) from public.creations),
    'published', (select count(*) from public.creation_publications where status = 'published'),
    'open_reports', (select count(*) from public.reports where status = 'open'),
    'popular', (select coalesce(jsonb_agg(x), '[]') from (select activity_key as key, count(*)::int as total from public.creations group by 1 order by 2 desc limit 10) x),
    'shared', (select coalesce(jsonb_agg(x), '[]') from (select activity_key as key, sum(total)::int as total from public.analytics_daily where event = 'share' group by 1 order by 2 desc limit 10) x),
    'daily', (select coalesce(jsonb_agg(x order by x.day), '[]') from (select day, event, sum(total)::int as total from public.analytics_daily where day > current_date - 14 group by 1, 2) x));
end $$;

-- Functions are executable by PUBLIC by default; close that, then open what is needed.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant execute on function public.is_admin(), public.publication_is_live(public.creation_publications) to anon, authenticated;
grant execute on function public.publish_creation(uuid, text, jsonb, jsonb, text, timestamptz), public.unpublish_creation(uuid),
  public.moderate_publication(uuid, text), public.set_user_suspended(uuid, boolean), public.set_user_admin(uuid, boolean),
  public.admin_stats() to authenticated;
