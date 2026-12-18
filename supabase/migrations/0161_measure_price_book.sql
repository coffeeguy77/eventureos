-- Measure Kit price book: one shared set of material prices per business (Web Culture), shown to everyone using the
-- Deck Planner with the date they were last checked. Anyone can read it; only the business's owners/admins/managers can
-- change it, and at most once every 24 hours.
create table if not exists public.measure_price_book (
  organisation_id uuid primary key references public.organisations(id) on delete cascade,
  prices jsonb not null default '{}'::jsonb check (jsonb_typeof(prices) = 'object' and octet_length(prices::text) <= 50000),
  updated_at timestamptz,
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.measure_price_book enable row level security;
drop policy if exists measure_price_book_read on public.measure_price_book;
drop policy if exists measure_price_book_insert on public.measure_price_book;
drop policy if exists measure_price_book_update on public.measure_price_book;
create policy measure_price_book_read on public.measure_price_book for select to anon, authenticated using (true);
create policy measure_price_book_insert on public.measure_price_book for insert to authenticated with check (public.is_org_manager(organisation_id));
create policy measure_price_book_update on public.measure_price_book for update to authenticated using (public.is_org_manager(organisation_id)) with check (public.is_org_manager(organisation_id));

create or replace function public.measure_price_book_stamp() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and old.updated_at is not null and old.updated_at > now() - interval '24 hours' then
    raise exception 'Prices were last updated %. They can be updated again after %.',
      to_char(old.updated_at at time zone 'Australia/Sydney', 'DD Mon at HH12:MI am'),
      to_char((old.updated_at + interval '24 hours') at time zone 'Australia/Sydney', 'DD Mon at HH12:MI am');
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists measure_price_book_stamp on public.measure_price_book;
create trigger measure_price_book_stamp before insert or update on public.measure_price_book for each row execute function public.measure_price_book_stamp();
