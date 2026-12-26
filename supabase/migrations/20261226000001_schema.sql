-- Funora schema: tables, constraints, indexes, triggers.
create extension if not exists citext with schema extensions;

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Accounts ------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Funora creator' check (char_length(display_name) between 1 and 60),
  username extensions.citext unique check (username::text ~ '^[a-zA-Z0-9_]{3,24}$'),
  avatar_path text check (char_length(avatar_path) <= 300),
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi', 'mr')),
  privacy jsonb not null default '{"showName": true}'::jsonb,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.admin_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'admin' check (role in ('admin')),
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Catalogue. The code registry is the source of truth for behaviour; these rows
-- hold what an administrator may change without a deploy. --------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text not null default '',
  sort_order int not null default 0,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9-]{2,80}$'),
  category_key text not null references public.categories (key) on update cascade,
  name text not null,
  engine text not null,
  is_enabled boolean not null default true,
  is_featured boolean not null default false,
  is_trending boolean not null default false,
  is_indexable boolean not null default true,
  slug_override text unique check (slug_override ~ '^[a-z0-9-]{2,80}$'),
  seo_title text check (char_length(seo_title) <= 120),
  seo_description text check (char_length(seo_description) <= 320),
  body_override text check (char_length(body_override) <= 8000),
  faqs_override jsonb check (faqs_override is null or jsonb_typeof(faqs_override) = 'array'),
  og_image_url text check (og_image_url ~ '^https://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index activities_category_idx on public.activities (category_key);

create table public.themes (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9-]{2,60}$'),
  name text not null,
  tokens jsonb not null check (jsonb_typeof(tokens) = 'object'),
  is_builtin boolean not null default false,
  is_enabled boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activity_templates (
  id uuid primary key default gen_random_uuid(),
  activity_key text not null references public.activities (key) on update cascade on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  content jsonb not null default '{}'::jsonb,
  design jsonb not null default '{}'::jsonb,
  is_enabled boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (activity_key, name)
);

-- Festivals: descriptive metadata lives in code; dates and extra greetings here.
create table public.festival_events (
  id uuid primary key default gen_random_uuid(),
  festival_key text not null check (festival_key ~ '^[a-z0-9-]{2,60}$'),
  starts_on date not null,
  ends_on date,
  region text not null default 'all',
  is_approximate boolean not null default true,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or ends_on >= starts_on),
  unique (festival_key, starts_on, region)
);
create index festival_events_lookup_idx on public.festival_events (festival_key, starts_on);

create table public.festival_templates (
  id uuid primary key default gen_random_uuid(),
  festival_key text not null check (festival_key ~ '^[a-z0-9-]{2,60}$'),
  language text not null default 'en' check (language in ('en', 'hi', 'mr')),
  message text not null check (char_length(message) between 1 and 600),
  is_reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (festival_key, language, message)
);

-- Creations -----------------------------------------------------------------
-- `creations` is the private working copy. What the public sees is the snapshot
-- in `creation_publications`; answers live apart in `publication_secrets`.
create table public.creations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  activity_key text not null references public.activities (key) on update cascade,
  title text not null default 'Untitled' check (char_length(title) between 1 and 120),
  content jsonb not null default '{}'::jsonb check (pg_column_size(content) <= 200000),
  design jsonb not null default '{}'::jsonb check (pg_column_size(design) <= 20000),
  settings jsonb not null default '{}'::jsonb check (pg_column_size(settings) <= 8000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index creations_owner_idx on public.creations (owner_id, updated_at desc);
create index creations_activity_idx on public.creations (activity_key);

create table public.creation_publications (
  id uuid primary key default gen_random_uuid(),
  creation_id uuid not null unique references public.creations (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  activity_key text not null references public.activities (key) on update cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{6,90}$'),
  title text not null,
  snapshot jsonb not null check (pg_column_size(snapshot) <= 220000),
  status text not null default 'published' check (status in ('published', 'unpublished')),
  visibility text not null default 'unlisted' check (visibility in ('unlisted', 'public')),
  moderation_status text not null default 'ok' check (moderation_status in ('ok', 'blocked')),
  expires_at timestamptz,
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index publications_owner_idx on public.creation_publications (owner_id);
create index publications_activity_idx on public.creation_publications (activity_key);

create table public.publication_secrets (
  publication_id uuid primary key references public.creation_publications (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb
);

create table public.creation_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  creation_id uuid references public.creations (id) on delete set null,
  path text not null unique check (char_length(path) <= 300),
  mime_type text not null check (mime_type in ('image/webp', 'image/jpeg', 'image/png')),
  size_bytes int not null check (size_bytes between 1 and 2097152),
  created_at timestamptz not null default now()
);
create index assets_owner_idx on public.creation_assets (owner_id);
create index assets_creation_idx on public.creation_assets (creation_id);

create table public.creation_participants (
  id uuid primary key default gen_random_uuid(),
  creation_id uuid not null references public.creations (id) on delete cascade,
  token_hash text not null,
  display_name text not null default '' check (char_length(display_name) <= 60),
  created_at timestamptz not null default now(),
  unique (creation_id, token_hash)
);

create table public.creation_responses (
  id uuid primary key default gen_random_uuid(),
  creation_id uuid not null references public.creations (id) on delete cascade,
  participant_id uuid not null references public.creation_participants (id) on delete cascade,
  kind text not null check (kind in ('quiz', 'vote', 'message', 'rsvp', 'reply', 'challenge')),
  display_name text not null default '' check (char_length(display_name) <= 60),
  payload jsonb not null default '{}'::jsonb check (pg_column_size(payload) <= 20000),
  score int,
  max_score int,
  status text not null default 'visible' check (status in ('visible', 'pending', 'hidden')),
  owner_reply text check (char_length(owner_reply) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index responses_creation_idx on public.creation_responses (creation_id, created_at desc);
create index responses_board_idx on public.creation_responses (creation_id, score desc) where kind = 'quiz';
create index responses_participant_idx on public.creation_responses (participant_id);

create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  activity_key text not null references public.activities (key) on update cascade on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, activity_key)
);
create index favorites_activity_idx on public.favorites (activity_key);

-- Moderation, contact, analytics, rate limits --------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  publication_id uuid references public.creation_publications (id) on delete set null,
  slug text not null,
  reason text not null check (reason in ('harassment', 'hate', 'sexual', 'privacy', 'spam', 'other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  resolved_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reports_status_idx on public.reports (status, created_at desc);
create index reports_publication_idx on public.reports (publication_id);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  email text not null check (char_length(email) between 3 and 200),
  message text not null check (char_length(message) between 1 and 3000),
  is_handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- Daily counters only: no visitor identifiers are stored.
create table public.analytics_daily (
  id uuid primary key default gen_random_uuid(),
  day date not null default current_date,
  event text not null check (event in ('activity_view', 'creation_start', 'creation_saved', 'publish', 'share', 'link_visit', 'quiz_play', 'response')),
  activity_key text not null,
  creation_id uuid references public.creations (id) on delete cascade,
  total int not null default 0,
  unique nulls not distinct (day, event, activity_key, creation_id)
);
create index analytics_creation_idx on public.analytics_daily (creation_id, day);
create index analytics_event_idx on public.analytics_daily (event, day);

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits int not null default 1
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['profiles','categories','activities','themes','activity_templates','festival_events',
    'festival_templates','creations','creation_publications','creation_responses','reports'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- A profile row for every new account
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'Funora creator'), 60))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Usage limits that hold even if someone calls the API directly
create or replace function public.enforce_creation_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select is_suspended from public.profiles where id = new.owner_id) then
    raise exception 'account_suspended';
  end if;
  if (select count(*) from public.creations where owner_id = new.owner_id) >= 200 then
    raise exception 'creation_limit_reached';
  end if;
  return new;
end $$;
create trigger creation_limit before insert on public.creations
  for each row execute function public.enforce_creation_limit();

create or replace function public.enforce_asset_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.creation_assets where owner_id = new.owner_id) >= 300 then
    raise exception 'asset_limit_reached';
  end if;
  return new;
end $$;
create trigger asset_limit before insert on public.creation_assets
  for each row execute function public.enforce_asset_limit();
