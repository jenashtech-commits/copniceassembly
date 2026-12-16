-- Track one automatic push notification per published content record.
-- The service role is the only role allowed to read or write this table.
create table if not exists public.push_notification_logs (
  notification_key text primary key,
  title text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.push_notification_logs enable row level security;
revoke all on table public.push_notification_logs from anon, authenticated;
grant all on table public.push_notification_logs to service_role;
