-- My Word Journal: initial schema
-- Every user-owned table carries user_id and is locked to auth.uid() by RLS.
-- Admins get NO policy on journal content; they see aggregates through
-- security definer functions that never return entry text.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.entry_type as enum (
  'prophecy', 'word', 'scripture', 'dream', 'vision',
  'prayer', 'meditation', 'testimony', 'other'
);

create type public.app_role as enum ('user', 'admin');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_valid_timezone(tz text)
returns boolean
language sql
stable
as $$
  select exists (select 1 from pg_timezone_names where name = tz);
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  display_name      text check (char_length(display_name) <= 80),
  timezone          text not null default 'Africa/Lagos'
                    check (public.is_valid_timezone(timezone)),
  bible_translation text not null default 'KJV'
                    check (bible_translation in ('KJV', 'NIV')),
  role              public.app_role not null default 'user',
  onboarded_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Reminder settings (one row per user)
-- ---------------------------------------------------------------------------
create table public.reminder_settings (
  user_id          uuid primary key references auth.users (id) on delete cascade,
  -- Intervals are ISO-8601-ish strings the resurfacing job understands:
  -- '3 months', '6 months', '1 year', '30 days', '2 years'
  intervals        text[] not null default array['3 months', '6 months', '1 year'],
  push_enabled     boolean not null default true,
  email_digest     boolean not null default false,
  quiet_start      time not null default '21:30',
  quiet_end        time not null default '06:30',
  memory_time      time not null default '07:00',
  daily_nudge_time time,            -- null = daily nudge off
  updated_at       timestamptz not null default now(),
  check (cardinality(intervals) between 0 and 8)
);

create trigger reminder_settings_touch before update on public.reminder_settings
  for each row execute function public.touch_updated_at();

-- A new auth user gets a profile and reminder settings automatically.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.reminder_settings (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Entries
-- ---------------------------------------------------------------------------
create table public.entries (
  id              uuid primary key,          -- generated on the device, so offline entries keep their id
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type            public.entry_type not null default 'word',
  title           text check (char_length(title) <= 200),
  body_json       jsonb not null default '{}'::jsonb,
  body_text       text not null default '',
  transcript_text text not null default '',
  entry_at        timestamptz not null default now(),
  mood            text check (char_length(mood) <= 40),
  location        text check (char_length(location) <= 120),
  fulfilled_at    date,
  fulfilled_note  text,
  version         integer not null default 1,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz,
  search          tsvector generated always as (
                    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
                    setweight(to_tsvector('english', body_text), 'B') ||
                    setweight(to_tsvector('english', transcript_text), 'C')
                  ) stored,
  constraint fulfilled_only_for_promises check (
    fulfilled_at is null or type in ('prophecy', 'word', 'dream', 'vision')
  )
);

create index entries_user_time on public.entries (user_id, entry_at desc) where deleted_at is null;
create index entries_search on public.entries using gin (search);
create index entries_deleted on public.entries (deleted_at) where deleted_at is not null;

-- Previous versions: nothing is ever lost to last-write-wins.
create table public.entry_versions (
  id            bigint generated always as identity primary key,
  entry_id      uuid not null references public.entries (id) on delete cascade,
  user_id       uuid not null references auth.users (id) on delete cascade,
  version       integer not null,
  snapshot      jsonb not null,
  created_at    timestamptz not null default now()
);

create index entry_versions_entry on public.entry_versions (entry_id, version desc);

create or replace function public.version_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (old.title, old.body_json, old.type, old.entry_at, old.transcript_text,
      old.fulfilled_at, old.fulfilled_note)
     is distinct from
     (new.title, new.body_json, new.type, new.entry_at, new.transcript_text,
      new.fulfilled_at, new.fulfilled_note) then
    insert into public.entry_versions (entry_id, user_id, version, snapshot)
    values (old.id, old.user_id, old.version,
            to_jsonb(old) - 'search');
    new.version := old.version + 1;
  else
    new.version := old.version;
  end if;
  new.user_id := old.user_id;       -- an entry can never change owner
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

create trigger entries_version before update on public.entries
  for each row execute function public.version_entry();

-- ---------------------------------------------------------------------------
-- Tags
-- ---------------------------------------------------------------------------
create table public.tags (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name     text not null check (char_length(name) between 1 and 40),
  unique (user_id, name)
);

create table public.entry_tags (
  entry_id uuid not null references public.entries (id) on delete cascade,
  tag_id   uuid not null references public.tags (id) on delete cascade,
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (entry_id, tag_id)
);

-- ---------------------------------------------------------------------------
-- Scripture references found in entries
-- ---------------------------------------------------------------------------
create table public.scripture_refs (
  id          bigint generated always as identity primary key,
  entry_id    uuid not null references public.entries (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  book        text not null,
  chapter     smallint not null check (chapter > 0),
  verse_start smallint check (verse_start > 0),
  verse_end   smallint check (verse_end >= verse_start)
);

create index scripture_refs_lookup on public.scripture_refs (user_id, book, chapter);

-- ---------------------------------------------------------------------------
-- Attachments (images and voice notes)
-- ---------------------------------------------------------------------------
create table public.attachments (
  id                uuid primary key,
  entry_id          uuid not null references public.entries (id) on delete cascade,
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind              text not null check (kind in ('image', 'audio')),
  storage_path      text not null,
  bytes             integer not null check (bytes >= 0),
  duration_s        numeric(7, 1),
  transcript        text,
  transcript_status text not null default 'none'
                    check (transcript_status in ('none', 'queued', 'done', 'failed', 'limited')),
  created_at        timestamptz not null default now(),
  -- Files must live in the owner's folder: <user_id>/...
  check (split_part(storage_path, '/', 1) = user_id::text)
);

create index attachments_entry on public.attachments (entry_id);

-- ---------------------------------------------------------------------------
-- Memories (written by the resurfacing job only)
-- ---------------------------------------------------------------------------
create table public.memories (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  surfaced_on     date not null,
  interval_label  text not null,
  entry_ids       uuid[] not null check (cardinality(entry_ids) > 0),
  delivered_push  boolean not null default false,
  delivered_email boolean not null default false,
  opened_at       timestamptz,
  created_at      timestamptz not null default now(),
  unique (user_id, surfaced_on, interval_label)
);

-- ---------------------------------------------------------------------------
-- Push subscriptions
-- ---------------------------------------------------------------------------
create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth_key   text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Usage and fair-use limits
-- ---------------------------------------------------------------------------
create table public.usage_daily (
  user_id               uuid not null references auth.users (id) on delete cascade,
  day                   date not null,
  transcription_seconds integer not null default 0,
  emails_sent           integer not null default 0,
  pushes_sent           integer not null default 0,
  pushes_failed         integer not null default 0,
  primary key (user_id, day)
);

create table public.app_limits (
  key        text primary key,
  value      integer not null check (value >= 0),
  label      text not null,
  updated_at timestamptz not null default now()
);

insert into public.app_limits (key, value, label) values
  ('transcription_seconds_per_day', 900,       'Voice transcription per user per day (seconds)'),
  ('recording_seconds_max',         300,       'Longest single recording (seconds)'),
  ('storage_bytes_per_user',        524288000, 'File storage per user (bytes)'),
  ('image_max_dimension',           2000,      'Longest image side after resizing (pixels)');

-- ---------------------------------------------------------------------------
-- Bible text (public domain bundled; licensed translations cached per terms)
-- ---------------------------------------------------------------------------
create table public.bible_verses (
  translation text not null,
  book        text not null,
  chapter     smallint not null,
  verse       smallint not null,
  text        text not null,
  primary key (translation, book, chapter, verse)
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.reminder_settings  enable row level security;
alter table public.entries            enable row level security;
alter table public.entry_versions     enable row level security;
alter table public.tags               enable row level security;
alter table public.entry_tags         enable row level security;
alter table public.scripture_refs     enable row level security;
alter table public.attachments        enable row level security;
alter table public.memories           enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.usage_daily        enable row level security;
alter table public.app_limits         enable row level security;
alter table public.bible_verses       enable row level security;

-- Profiles: read and edit your own. The role column is not writable by users.
create policy "own profile: read"   on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile: update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke update on public.profiles from authenticated, anon;
grant update (display_name, timezone, bible_translation, onboarded_at) on public.profiles to authenticated;

create policy "own reminders: read"   on public.reminder_settings for select to authenticated using (user_id = (select auth.uid()));
create policy "own reminders: update" on public.reminder_settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Journal content: owner only, all operations. No admin policy exists.
create policy "own entries" on public.entries for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "own versions: read" on public.entry_versions for select to authenticated
  using (user_id = (select auth.uid()));

create policy "own tags" on public.tags for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "own entry tags" on public.entry_tags for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.entries e where e.id = entry_id and e.user_id = (select auth.uid()))
    and exists (select 1 from public.tags t where t.id = tag_id and t.user_id = (select auth.uid()))
  );

create policy "own scripture refs" on public.scripture_refs for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.entries e where e.id = entry_id and e.user_id = (select auth.uid()))
  );

create policy "own attachments" on public.attachments for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.entries e where e.id = entry_id and e.user_id = (select auth.uid()))
  );

create policy "own memories: read" on public.memories for select to authenticated
  using (user_id = (select auth.uid()));
create policy "own memories: mark opened" on public.memories for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke update on public.memories from authenticated, anon;
grant update (opened_at) on public.memories to authenticated;

create policy "own push subscriptions" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "own usage: read" on public.usage_daily for select to authenticated
  using (user_id = (select auth.uid()));

create policy "limits: anyone signed in can read" on public.app_limits for select to authenticated using (true);
create policy "limits: admins can change" on public.app_limits for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "bible: anyone signed in can read" on public.bible_verses for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- Account deletion: removes the auth user, which cascades to every table.
-- Storage files are removed by the delete-account Edge Function first.
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------------
-- Admin: aggregates and account status only. Never entry content.
-- ---------------------------------------------------------------------------
create or replace function public.admin_overview()
returns table (
  total_users bigint,
  onboarded_users bigint,
  active_users_7d bigint,
  entries_today bigint,
  entries_total bigint,
  storage_bytes bigint,
  transcription_seconds_today bigint,
  emails_sent_today bigint,
  pushes_sent_today bigint,
  pushes_failed_today bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  return query
  select
    (select count(*) from auth.users),
    (select count(*) from public.profiles where onboarded_at is not null),
    (select count(distinct user_id) from public.entries where updated_at > now() - interval '7 days'),
    (select count(*) from public.entries where created_at >= date_trunc('day', now())),
    (select count(*) from public.entries where deleted_at is null),
    (select coalesce(sum(bytes), 0)::bigint from public.attachments),
    (select coalesce(sum(transcription_seconds), 0)::bigint from public.usage_daily where day = current_date),
    (select coalesce(sum(emails_sent), 0)::bigint from public.usage_daily where day = current_date),
    (select coalesce(sum(pushes_sent), 0)::bigint from public.usage_daily where day = current_date),
    (select coalesce(sum(pushes_failed), 0)::bigint from public.usage_daily where day = current_date);
end;
$$;

create or replace function public.admin_account_status(lookup_email text)
returns table (
  user_id uuid,
  signed_up_at timestamptz,
  last_sign_in_at timestamptz,
  onboarded boolean,
  entry_count bigint,
  storage_bytes bigint,
  role public.app_role
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  return query
  select u.id, u.created_at, u.last_sign_in_at,
         p.onboarded_at is not null,
         (select count(*) from public.entries e where e.user_id = u.id and e.deleted_at is null),
         (select coalesce(sum(a.bytes), 0)::bigint from public.attachments a where a.user_id = u.id),
         p.role
  from auth.users u
  join public.profiles p on p.id = u.id
  where lower(u.email) = lower(lookup_email);
end;
$$;

revoke all on function public.admin_overview() from public, anon;
revoke all on function public.admin_account_status(text) from public, anon;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_account_status(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: one private bucket, each user confined to their own folder.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('journal-media', 'journal-media', false)
on conflict (id) do nothing;

create policy "media: own folder read" on storage.objects for select to authenticated
  using (bucket_id = 'journal-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "media: own folder write" on storage.objects for insert to authenticated
  with check (bucket_id = 'journal-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "media: own folder delete" on storage.objects for delete to authenticated
  using (bucket_id = 'journal-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
