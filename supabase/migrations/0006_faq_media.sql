-- Additive migration for How To Order guide media (photos & short videos)
-- and a separate public storage bucket with a 20 MiB object limit.

alter table public.faq
  add column if not exists media jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'faq_media_is_array'
      and conrelid = 'public.faq'::regclass
  ) then
    alter table public.faq
      add constraint faq_media_is_array check (jsonb_typeof(media) = 'array');
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'guide-media',
  'guide-media',
  true,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
