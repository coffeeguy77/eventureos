-- =====================================================================
-- 0127_wholesale_contracts.sql
--
-- Supply agreements for wholesale customers, shown in the customer's own portal (their ordering link):
--   term dates, auto-renewal and the notice period, the price per kg, the monthly minimum, equipment on loan,
--   the agreement file (PDF in the documents bucket) — and an OPT-IN renewal reminder the customer switches on
--   themselves (off by default; the business never sends one unless the customer asked for it).
-- Adds one table; changes nothing that exists. Safe to run more than once.
-- =====================================================================

create table if not exists public.wholesale_contracts (
  id                  uuid primary key default gen_random_uuid(),
  organisation_id     uuid not null references public.organisations(id) on delete cascade,
  customer_id         uuid not null references public.wholesale_customers(id) on delete cascade,
  title               text not null default 'Wholesale Coffee Supply Agreement',
  status              text not null default 'active' check (status in ('draft', 'active', 'ended')),
  -- the term
  start_date          date,
  end_date            date,                                  -- end of the current term
  term_months         integer not null default 24 check (term_months between 1 and 120),
  auto_renew          boolean not null default true,         -- renews for the same term unless notice is given
  notice_days         integer not null default 30 check (notice_days between 0 and 365),
  -- who signed / who it's with
  contact_name        text,
  contact_email       text,
  signed              boolean not null default false,
  signed_on           date,
  signed_by           text,
  -- commercial terms shown to the customer
  price_per_kg        numeric(10,2),
  price_note          text,                                  -- e.g. how the per-kg price moves with the market
  minimum_kg_month    numeric(10,2),
  equipment           jsonb not null default '[]'::jsonb,     -- [{ item, qty, serial, value }]
  -- the agreement itself
  document_path       text,                                  -- documents bucket: <org>/contracts/<file>
  document_name       text,
  visible_to_customer boolean not null default true,
  -- the customer's own renewal reminder (opt-in)
  reminder_opt_in     boolean not null default false,
  reminder_days       integer not null default 60 check (reminder_days between 7 and 180),
  reminder_email      text,
  reminder_opted_at   timestamptz,
  reminder_sent_for   date,                                  -- the term end a reminder was last sent for
  notes               text,                                  -- internal only, never shown to the customer
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists wholesale_contracts_org_idx on public.wholesale_contracts (organisation_id, end_date);
create index if not exists wholesale_contracts_customer_idx on public.wholesale_contracts (customer_id);

-- Office access: staff read, owners/managers change. The customer's portal reads through the server (service role),
-- matched to their private ordering link — never directly.
alter table public.wholesale_contracts enable row level security;
drop policy if exists wholesale_contracts_select on public.wholesale_contracts;
create policy wholesale_contracts_select on public.wholesale_contracts for select to authenticated using (public.is_org_staff(organisation_id));
drop policy if exists wholesale_contracts_insert on public.wholesale_contracts;
create policy wholesale_contracts_insert on public.wholesale_contracts for insert to authenticated with check (public.is_org_manager(organisation_id));
drop policy if exists wholesale_contracts_update on public.wholesale_contracts;
create policy wholesale_contracts_update on public.wholesale_contracts for update to authenticated using (public.is_org_manager(organisation_id)) with check (public.is_org_manager(organisation_id));
drop policy if exists wholesale_contracts_delete on public.wholesale_contracts;
create policy wholesale_contracts_delete on public.wholesale_contracts for delete to authenticated using (public.is_org_manager(organisation_id));
