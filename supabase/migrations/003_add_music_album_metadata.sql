-- Add album metadata for bulk music uploads.
alter table public.media
  add column if not exists album_id text,
  add column if not exists album_title text,
  add column if not exists track_number integer;

create index if not exists media_album_tracks_idx
  on public.media (album_id, track_number)
  where album_id is not null;
