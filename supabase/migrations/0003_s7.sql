alter table public.products add column if not exists price_text text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.products'::regclass and conname = 'products_price_text_length'
  ) then
    alter table public.products add constraint products_price_text_length check (char_length(price_text) <= 40);
  end if;
end;
$$;
