-- 0134 — Printing: the sign price guide (catalogue of priced items) used to quote and invoice print jobs.
-- Imported from the price guide extraction (stable refs WC-00001…). Every row starts disabled and unreviewed: staff check
-- each price before it's shown to customers. 2023 benchmark and proposed 2026 price are kept separately. Money in cents.
create table if not exists public.print_price_items (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  ref              text not null,                  -- stable import id, e.g. WC-00001
  category         text not null,
  product          text not null,
  variant          text,
  unit             text not null,                  -- as supplied: each, letter, set of 2, m2, person-hour, job example…
  price_cents      integer check (price_cents is null or price_cents >= 0),   -- selling price ex GST (starts as the proposed 2026 price)
  price_2023_cents integer,                        -- 2023 benchmark, as supplied
  price_2026_cents integer,                        -- proposed 2026 price, as supplied
  uplift_pct       numeric(6,2),
  minimum_cents    integer check (minimum_cents is null or minimum_cents >= 0),
  cost_cents       integer check (cost_cents is null or cost_cents >= 0),     -- unknown = null, never 0
  source_page      integer,
  enabled          boolean not null default false, -- shown to customers (only once reviewed)
  reviewed         boolean not null default false, -- a person has checked this price
  flag             text,                           -- why it needs a closer look (import checks)
  raw              jsonb not null default '{}'::jsonb,
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (organisation_id, ref)
);
create index if not exists print_price_items_org_cat_idx on public.print_price_items (organisation_id, category, product);
alter table public.print_price_items enable row level security;
drop policy if exists print_price_items_select on public.print_price_items;
create policy print_price_items_select on public.print_price_items for select to authenticated using (public.is_org_staff(organisation_id));
drop policy if exists print_price_items_write on public.print_price_items;
create policy print_price_items_write on public.print_price_items for all to authenticated using (public.is_org_manager(organisation_id)) with check (public.is_org_manager(organisation_id));

-- The full category list (products not yet priced are shells, quoted by hand until prices are added)
create table if not exists public.print_price_categories (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  category         text not null,
  product          text not null,
  enabled          boolean not null default false,
  pricing_mode     text not null default 'manual_review',
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  unique (organisation_id, category, product)
);
alter table public.print_price_categories enable row level security;
drop policy if exists print_price_categories_select on public.print_price_categories;
create policy print_price_categories_select on public.print_price_categories for select to authenticated using (public.is_org_staff(organisation_id));
drop policy if exists print_price_categories_write on public.print_price_categories;
create policy print_price_categories_write on public.print_price_categories for all to authenticated using (public.is_org_manager(organisation_id)) with check (public.is_org_manager(organisation_id));
