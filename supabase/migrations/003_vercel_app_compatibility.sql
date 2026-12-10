-- NIC Assembly website compatibility for the standalone Vercel app.
-- Additive only: preserves existing profiles, events, sermons, giving records and storage objects.

-- Public visitors must be able to read published programme information.
drop policy if exists "Public can read published events" on public.events;
create policy "Public can read published events" on public.events
for select to anon, authenticated using (published = true);

drop policy if exists "Admins can manage events" on public.events;
create policy "Admins can manage events" on public.events
for all to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

drop policy if exists "Public can read published sermons" on public.sermons;
create policy "Public can read published sermons" on public.sermons
for select to anon, authenticated using (published = true);

drop policy if exists "Admins can manage sermons" on public.sermons;
create policy "Admins can manage sermons" on public.sermons
for all to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- Publicly visible flyer classifications let the homepage categorize the public bucket.
drop policy if exists "Public can view flyer categories" on public.flyer_categories;
create policy "Public can view flyer categories" on public.flyer_categories
for select to anon, authenticated using (true);

-- Public browser access needs both RLS policies and SQL privileges.
grant usage on schema public to anon;
grant select on public.events, public.sermons, public.flyer_categories to anon;
grant insert, update, delete on public.events, public.sermons to authenticated;
grant delete on public.flyer_categories to authenticated;

drop policy if exists "Admins can delete flyer categories" on public.flyer_categories;
create policy "Admins can delete flyer categories" on public.flyer_categories
for delete to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

-- Officer directory.
create table if not exists public.officers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  designation text not null default 'Other',
  position text,
  phone text,
  photo_url text,
  sort integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.officers enable row level security;
drop policy if exists "Public can read officers" on public.officers;
create policy "Public can read officers" on public.officers for select to anon, authenticated using (true);
drop policy if exists "Admins can manage officers" on public.officers;
create policy "Admins can manage officers" on public.officers for all to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));
grant select on public.officers to anon, authenticated;
grant insert, update, delete on public.officers to authenticated;

-- Additional media formats (sermons continue to use the existing sermons table).
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('song','article','pdf')),
  title text not null,
  subtitle text,
  body text,
  file_url text,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.media enable row level security;
drop policy if exists "Public can read published media" on public.media;
create policy "Public can read published media" on public.media for select to anon, authenticated using (published = true);
drop policy if exists "Admins can manage media" on public.media;
create policy "Admins can manage media" on public.media for all to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));
grant select on public.media to anon, authenticated;
grant insert, update, delete on public.media to authenticated;

-- Anonymous public giving is kept separate from member-linked giving_records.
create table if not exists public.public_donations (
  id uuid primary key default gen_random_uuid(),
  donor_name text not null default 'Anonymous',
  donor_contact text,
  fund text not null,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'GHS',
  reference text not null unique,
  payment_status text not null default 'successful' check (payment_status in ('successful')),
  created_at timestamptz not null default now()
);
alter table public.public_donations enable row level security;
drop policy if exists "Admins can read public donations" on public.public_donations;
create policy "Admins can read public donations" on public.public_donations
for select to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));
grant select on public.public_donations to authenticated;

-- Public read access is limited to the existing public flyers bucket.
drop policy if exists "Public can list NIC flyers" on storage.objects;
create policy "Public can list NIC flyers" on storage.objects for select to anon, authenticated
using (bucket_id = 'flyers');

drop policy if exists "Admins can upload NIC flyers" on storage.objects;
create policy "Admins can upload NIC flyers" on storage.objects for insert to authenticated
with check (bucket_id = 'flyers' and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

drop policy if exists "Admins can update NIC flyers" on storage.objects;
create policy "Admins can update NIC flyers" on storage.objects for update to authenticated
using (bucket_id = 'flyers' and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
with check (bucket_id = 'flyers' and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

drop policy if exists "Admins can delete NIC flyers" on storage.objects;
create policy "Admins can delete NIC flyers" on storage.objects for delete to authenticated
using (bucket_id = 'flyers' and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));
