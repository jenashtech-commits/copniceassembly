-- Persist NIC Assembly flyer categories so normal app visits never run OCR.
create table if not exists public.flyer_categories (
  path text primary key,
  category text not null check (category in ('programme', 'birthday', 'other')),
  classified_at timestamptz not null default now()
);
alter table public.flyer_categories enable row level security;

drop policy if exists "Authenticated members can view flyer categories" on public.flyer_categories;
create policy "Authenticated members can view flyer categories"
on public.flyer_categories for select to authenticated using (true);

drop policy if exists "Admins can insert flyer categories" on public.flyer_categories;
create policy "Admins can insert flyer categories"
on public.flyer_categories for insert to authenticated
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

drop policy if exists "Admins can update flyer categories" on public.flyer_categories;
create policy "Admins can update flyer categories"
on public.flyer_categories for update to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'));

grant select on public.flyer_categories to authenticated;
grant insert, update on public.flyer_categories to authenticated;
