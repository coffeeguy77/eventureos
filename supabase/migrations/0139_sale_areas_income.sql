-- Business Sales: business areas and Xero income. Additive only.
--  · areas: the seller's parts of the business (e.g. Café, Coffee Roastery, Catering). Square locations, Xero income,
--    expenses and crew can each belong to one; a buyer can untick an area to see the P&L without its income and costs.
--  · Xero income lines: an income account (e.g. Catering income) or a customer (e.g. Ordermentum), with their monthly
--    amounts in sale_xero_income (ex GST), brought in with the supplier spend.
alter table public.sale_units add column if not exists areas jsonb not null default '[]'::jsonb;
alter table public.sale_units add column if not exists square_areas jsonb not null default '{}'::jsonb;   -- location_id → area
alter table public.sale_expenses add column if not exists area text;
alter table public.sale_staff add column if not exists area text;

create table if not exists public.sale_income (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  unit_id          uuid not null references public.sale_units(id) on delete cascade,
  position         int not null default 0,
  kind             text not null check (kind in ('account', 'contact')),
  ref              text not null,                 -- Xero account code, or contact id
  name             text not null,
  area             text,
  share_pct        numeric(6,2) not null default 100,
  created_at       timestamptz not null default now()
);
create index if not exists sale_income_unit on public.sale_income (unit_id, position);

create table if not exists public.sale_xero_income (
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  kind             text not null check (kind in ('account', 'contact')),
  ref              text not null,
  name             text not null,
  month            date not null,
  amount           numeric(14,2) not null default 0,
  primary key (organisation_id, kind, ref, month)
);

do $$
declare t text;
begin
  foreach t in array array['sale_income', 'sale_xero_income'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_select', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_org_manager(organisation_id))', t || '_select', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_org_manager(organisation_id))', t || '_insert', t);
    execute format('drop policy if exists %I on public.%I', t || '_update', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_org_manager(organisation_id)) with check (public.is_org_manager(organisation_id))', t || '_update', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_org_manager(organisation_id))', t || '_delete', t);
  end loop;
end $$;
