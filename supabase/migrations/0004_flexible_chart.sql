-- Owner feedback 2026-12-17: size chart with editable column titles, any number of columns and
-- free text cells (e.g. "20 x 15 cm", "Rp85.000"); optional struck-through old price.
-- Additive only: size_chart_rows stays (no longer read) so this can run before the new code ships.

alter table public.products add column if not exists size_chart jsonb;
alter table public.products add column if not exists price_old_text text;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.products'::regclass and conname = 'products_price_old_text_length') then
    alter table public.products add constraint products_price_old_text_length check (char_length(price_old_text) <= 40);
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.products'::regclass and conname = 'products_size_chart_shape') then
    alter table public.products add constraint products_size_chart_shape check (
      size_chart is null or (jsonb_typeof(size_chart -> 'columns') = 'array' and jsonb_typeof(size_chart -> 'rows') = 'array')
    );
  end if;
end;
$$;

-- Copy the old fixed 3-column rows into the new shape, numbers as text ("22.50" -> "22.5").
update public.products p
set size_chart = jsonb_build_object(
  'columns', jsonb_build_array('Size', 'Product Size (up to)', 'Book Fit'),
  'rows', (
    select jsonb_agg(jsonb_build_array(
      r.size,
      coalesce(trim_scale(r.product_size)::text, ''),
      coalesce(trim_scale(r.book_fit)::text, '')
    ) order by r.sort, r.id)
    from public.size_chart_rows r where r.product_id = p.id
  )
)
where p.size_chart is null and exists (select 1 from public.size_chart_rows r where r.product_id = p.id);
