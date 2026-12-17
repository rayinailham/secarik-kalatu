-- Admin drafts: what the owner is editing, saved automatically, not shown on the web until published.
-- key: 'catalog' | 'faq' | 'storefront' | 'settings' | 'product:<uuid>'; value: the page's form entries.
create table if not exists public.drafts (
  key text primary key check (char_length(key) <= 80),
  value jsonb not null check (jsonb_typeof(value) = 'array'),
  updated_at timestamptz not null default now()
);
-- No policies: only the server (service role) reads and writes drafts.
alter table public.drafts enable row level security;
