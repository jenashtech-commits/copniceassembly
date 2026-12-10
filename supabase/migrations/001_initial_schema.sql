-- NIC Assembly: initial application schema
-- Apply in the Supabase SQL Editor for project nkvpaeshfsrnsyldixmd.
-- Uses Supabase Auth identities; never expose the service-role key in the browser.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone text,
  assembly_name text not null default 'NIC Assembly',
  membership_number text unique,
  role text not null default 'member' check (role in ('member', 'leader', 'admin')),
  account_status text not null default 'active' check (account_status in ('active', 'pending', 'suspended')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- Existing projects may already have a minimal profiles table.
-- Add the columns used by the member profile and protection trigger.
alter table public.profiles
  add column if not exists phone text,
  add column if not exists assembly_name text not null default 'NIC Assembly',
  add column if not exists membership_number text,
  add column if not exists account_status text not null default 'active',
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists profiles_membership_number_uidx
  on public.profiles (membership_number)
  where membership_number is not null;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(), title text not null, description text, location text,
  starts_at timestamptz not null, ends_at timestamptz, image_url text,
  published boolean not null default false, created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint events_valid_dates check (ends_at is null or ends_at >= starts_at)
);
create table if not exists public.sermons (
  id uuid primary key default gen_random_uuid(), title text not null, speaker text, scripture text,
  sermon_date date not null default current_date, category text,
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  summary text, notes jsonb not null default '[]'::jsonb, audio_url text,
  published boolean not null default false, created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text, request text not null, is_confidential boolean not null default true,
  status text not null default 'submitted' check (status in ('submitted', 'praying', 'answered', 'closed')),
  pastoral_response text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.giving_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  giving_type text not null check (giving_type in ('tithe', 'offering', 'thanksgiving', 'donation', 'other')),
  amount numeric(12,2) not null check (amount > 0), currency text not null default 'GHS',
  reference text, payment_method text,
  payment_status text not null default 'recorded' check (payment_status in ('pending', 'successful', 'failed', 'recorded')),
  given_at timestamptz not null default now(), created_at timestamptz not null default now()
);
create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_type text not null check (item_type in ('sermon', 'bible_verse')),
  item_id uuid, item_data jsonb, created_at timestamptz not null default now(),
  constraint saved_items_reference check (item_id is not null or item_data is not null),
  constraint saved_items_unique unique (user_id, item_type, item_id)
);

-- Compatibility for the older NIC events table already present in this project.
-- Preserve its bigint IDs and original event_date/event_time/category fields.
alter table public.events
  add column if not exists description text,
  add column if not exists starts_at timestamptz,
  add column if not exists ends_at timestamptz,
  add column if not exists image_url text,
  add column if not exists published boolean not null default false,
  add column if not exists created_by uuid references public.profiles(id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

-- Populate the new timestamp from the existing date without overwriting legacy fields.
update public.events
set starts_at = event_date::timestamp at time zone 'UTC'
where starts_at is null and event_date is not null;

-- Sermons is new in this project; this is safe whether it was just created
-- above or already existed from an earlier attempt.
alter table public.sermons
  add column if not exists published boolean not null default false;

create index if not exists events_published_starts_idx on public.events (published, starts_at);
create index if not exists sermons_published_date_idx on public.sermons (published, sermon_date desc);
create index if not exists prayer_requests_user_created_idx on public.prayer_requests (user_id, created_at desc);
create index if not exists giving_records_user_date_idx on public.giving_records (user_id, given_at desc);
create index if not exists saved_items_user_idx on public.saved_items (user_id, created_at desc);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Backfill profiles for accounts created before this migration.
insert into public.profiles (id, full_name)
select id, nullif(trim(coalesce(raw_user_meta_data ->> 'full_name', '')), '')
from auth.users on conflict (id) do nothing;

create or replace function public.protect_profile_privileges()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if auth.uid() is not null and auth.uid() = old.id then
    if new.role is distinct from old.role
       or new.account_status is distinct from old.account_status
       or new.membership_number is distinct from old.membership_number then
      raise exception 'You are not permitted to change role, account status, or membership number.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists protect_profile_privileges_trigger on public.profiles;
create trigger protect_profile_privileges_trigger before update on public.profiles
for each row execute procedure public.protect_profile_privileges();

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.sermons enable row level security;
alter table public.prayer_requests enable row level security;
alter table public.giving_records enable row level security;
alter table public.saved_items enable row level security;

drop policy if exists "Members can view own profile" on public.profiles;
create policy "Members can view own profile" on public.profiles
for select to authenticated using (id = (select auth.uid()));
drop policy if exists "Members can update own profile" on public.profiles;
create policy "Members can update own profile" on public.profiles
for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "Authenticated members can read published events" on public.events;
create policy "Authenticated members can read published events" on public.events
for select to authenticated using (published = true);
drop policy if exists "Authenticated members can read published sermons" on public.sermons;
create policy "Authenticated members can read published sermons" on public.sermons
for select to authenticated using (published = true);

drop policy if exists "Members can view own prayer requests" on public.prayer_requests;
create policy "Members can view own prayer requests" on public.prayer_requests
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Members can submit own prayer requests" on public.prayer_requests;
create policy "Members can submit own prayer requests" on public.prayer_requests
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Members can edit own prayer requests" on public.prayer_requests;
create policy "Members can edit own prayer requests" on public.prayer_requests
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Members can view own giving records" on public.giving_records;
create policy "Members can view own giving records" on public.giving_records
for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Members can manage own saved items" on public.saved_items;
create policy "Members can manage own saved items" on public.saved_items
for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.events, public.sermons to authenticated;
grant select, insert, update on public.prayer_requests to authenticated;
grant select on public.giving_records to authenticated;
grant select, insert, update, delete on public.saved_items to authenticated;
