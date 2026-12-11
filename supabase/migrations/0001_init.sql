create type public.variant_status as enum ('available', 'booked', 'sold');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  type text not null,
  desc_id text not null,
  bullets text[] not null default '{}',
  sizes text[] not null default '{}',
  sort int not null default 0,
  published boolean not null default false,
  highlight boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_photos (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  path text not null,
  thumb_path text,
  width int,
  height int,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  sizes text[] not null default '{}',
  photo_path text,
  thumb_path text,
  status public.variant_status not null default 'available',
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.size_chart_rows (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  product_size numeric,
  book_fit numeric,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.faq (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();
create trigger product_photos_updated_at before update on public.product_photos for each row execute function public.set_updated_at();
create trigger variants_updated_at before update on public.variants for each row execute function public.set_updated_at();
create trigger size_chart_rows_updated_at before update on public.size_chart_rows for each row execute function public.set_updated_at();
create trigger faq_updated_at before update on public.faq for each row execute function public.set_updated_at();
create trigger settings_updated_at before update on public.settings for each row execute function public.set_updated_at();

alter table public.products enable row level security;
alter table public.product_photos enable row level security;
alter table public.variants enable row level security;
alter table public.size_chart_rows enable row level security;
alter table public.faq enable row level security;
alter table public.settings enable row level security;

create policy products_read_published on public.products for select to anon, authenticated using (published);
create policy product_photos_read_published on public.product_photos for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id and p.published));
create policy variants_read_published on public.variants for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id and p.published));
create policy size_chart_rows_read_published on public.size_chart_rows for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id and p.published));
create policy faq_read on public.faq for select to anon, authenticated using (true);
create policy settings_read on public.settings for select to anon, authenticated using (true);

grant select on public.products, public.product_photos, public.variants, public.size_chart_rows, public.faq, public.settings to anon, authenticated;
revoke insert, update, delete on public.products, public.product_photos, public.variants, public.size_chart_rows, public.faq, public.settings from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
