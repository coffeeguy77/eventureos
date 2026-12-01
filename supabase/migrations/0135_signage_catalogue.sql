-- 0135 — Signage: the customer-facing catalogue (categories → subcategories → products → options), versioned price
-- books, quotes and baskets, 3D printer profiles and slicing results, and the annual price review.
-- One catalogue per business (Printing app). Every table is additive; the existing print_price_items /
-- print_price_categories / print_jobs keep every row and keep working. Money in cents, ex GST.

-- ── Catalogue ─────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.sg_categories (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  slug             text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  name             text not null,
  blurb            text,                                -- one line on the tile
  description      text,                                -- the category page's intro
  icon             text not null default 'box',          -- icon key (lib/signage/icons.ts)
  photo_url        text,                                -- optional photo; the icon shows until one is added
  seo_title        text,
  seo_description  text,
  visible          boolean not null default true,
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (organisation_id, slug)
);

create table if not exists public.sg_subcategories (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  category_id      uuid not null references public.sg_categories(id) on delete cascade,
  slug             text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  name             text not null,
  blurb            text,
  icon             text not null default 'box',
  photo_url        text,
  visible          boolean not null default true,
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (category_id, slug)
);

create table if not exists public.sg_products (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  category_id      uuid not null references public.sg_categories(id) on delete cascade,
  subcategory_id   uuid references public.sg_subcategories(id) on delete set null,
  slug             text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  name             text not null,
  blurb            text,
  description      text,
  icon             text not null default 'box',
  photo_url        text,
  engine           text not null default 'manual' check (engine in ('area','roll','tiered','package','print3d','manual')),
  quote_mode       text not null default 'manual' check (quote_mode in ('instant','estimate','manual')),
  config           jsonb not null default '{}'::jsonb,   -- engine settings (which price rows, dimensions, limits)
  keywords         text,                                 -- extra words for search
  seo_title        text,
  seo_description  text,
  legacy           jsonb not null default '[]'::jsonb,   -- [{category, product}] rows of print_price_categories this replaces
  turnaround       text,                                 -- e.g. "2–4 business days"
  visible          boolean not null default true,
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (organisation_id, slug)
);
create index if not exists sg_products_cat on public.sg_products (category_id, position);

create table if not exists public.sg_options (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  product_id       uuid not null references public.sg_products(id) on delete cascade,
  kind             text not null check (kind in ('material','finish','cutting','install','extra')),
  slug             text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  name             text not null,
  blurb            text,
  icon             text,
  photo_url        text,
  price_key        text,                                 -- sg_prices.key; null = no extra charge
  per              text not null default 'job' check (per in ('job','m2','lm','each','hour')),
  is_default       boolean not null default false,
  visible          boolean not null default true,
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  unique (product_id, kind, slug)
);

-- ── Versioned price books ─────────────────────────────────────────────────────────────────────────
create table if not exists public.sg_price_versions (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  number           integer not null,
  status           text not null default 'draft' check (status in ('draft','proposed','published','retired')),
  source           text not null default 'manual' check (source in ('manual','import','review')),
  note             text,
  created_by       uuid references public.users(id) default auth.uid(),
  created_at       timestamptz not null default now(),
  published_at     timestamptz,
  published_by     uuid references public.users(id),
  unique (organisation_id, number)
);
-- at most one published price book per business
create unique index if not exists sg_price_versions_one_live on public.sg_price_versions (organisation_id) where status = 'published';

create table if not exists public.sg_prices (
  id                  uuid primary key default gen_random_uuid(),
  organisation_id     uuid not null references public.organisations(id) on delete cascade,
  version_id          uuid not null references public.sg_price_versions(id) on delete cascade,
  key                 text not null,                     -- e.g. WC-00001 (from the price list), roll:print_lm, m3d:prusa-mk4:hour
  label               text not null,
  grp                 text,                              -- grouping in the admin (category · product)
  variant             text,
  unit                text not null default 'each',
  supplier_cost_cents integer check (supplier_cost_cents is null or supplier_cost_cents >= 0),
  labour_rate_cents   integer check (labour_rate_cents is null or labour_rate_cents >= 0),
  margin_pct          numeric(7,2),
  retail_cents        integer check (retail_cents is null or retail_cents >= 0),  -- what the customer pays, ex GST
  minimum_cents       integer check (minimum_cents is null or minimum_cents >= 0),
  reviewed            boolean not null default false,    -- a person has checked it; unchecked prices are never quoted
  meta                jsonb not null default '{}'::jsonb,
  updated_at          timestamptz not null default now(),
  unique (version_id, key)
);
create index if not exists sg_prices_org_version on public.sg_prices (organisation_id, version_id);

-- ── Quotes and baskets ────────────────────────────────────────────────────────────────────────────
create table if not exists public.sg_quotes (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  number           text,
  token            text not null default replace(gen_random_uuid()::text, '-', ''),
  status           text not null default 'basket' check (status in ('basket','saved','submitted','cancelled')),
  contact_name     text,
  contact_email    text,
  contact_phone    text,
  company          text,
  notes            text,
  needed_by        date,
  delivery         text,
  ex_gst_cents     integer not null default 0,
  gst_cents        integer not null default 0,
  total_cents      integer not null default 0,
  mode             text not null default 'manual' check (mode in ('instant','estimate','manual')),
  print_job_id     uuid references public.print_jobs(id) on delete set null,
  site             text,                                 -- where it came from (webculture.au, a LeadPages site…)
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  submitted_at     timestamptz
);
create index if not exists sg_quotes_org on public.sg_quotes (organisation_id, created_at desc);

create table if not exists public.sg_quote_lines (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  quote_id         uuid not null references public.sg_quotes(id) on delete cascade,
  product_id       uuid references public.sg_products(id) on delete set null,
  version_id       uuid references public.sg_price_versions(id) on delete set null,  -- the price book it was priced from
  product_name     text not null,
  config           jsonb not null default '{}'::jsonb,   -- what the customer chose
  lines            jsonb not null default '[]'::jsonb,   -- the priced lines, frozen
  ex_gst_cents     integer not null default 0,
  mode             text not null default 'manual' check (mode in ('instant','estimate','manual')),
  files            jsonb not null default '[]'::jsonb,   -- [{name, path, size, type, checks}]
  position         integer not null default 0,
  created_at       timestamptz not null default now()
);
create index if not exists sg_quote_lines_quote on public.sg_quote_lines (quote_id, position);

create or replace function public.sg_quote_number() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.number is null then new.number := 'SQ-' || public.next_org_number(new.organisation_id, 'signage_quote', 1001); end if;
  return new;
end $$;
revoke all on function public.sg_quote_number() from public, anon, authenticated;
drop trigger if exists sg_quotes_number on public.sg_quotes;
create trigger sg_quotes_number before insert on public.sg_quotes for each row execute function public.sg_quote_number();

-- ── 3D printing ───────────────────────────────────────────────────────────────────────────────────
create table if not exists public.sg_machines (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  slug             text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  name             text not null,
  slicer           text not null check (slicer in ('prusaslicer','orcaslicer')),
  printer_profile  text not null,                        -- the slicer's printer preset name
  colours          integer not null default 1 check (colours between 1 and 16),
  bed_x_mm         integer not null default 250,
  bed_y_mm         integer not null default 210,
  bed_z_mm         integer not null default 220,
  materials        jsonb not null default '[]'::jsonb,   -- [{slug, name, filament_profile, density, visible}]
  qualities        jsonb not null default '[]'::jsonb,   -- [{slug, name, process_profile, layer_mm}]
  validated        boolean not null default false,       -- slicer results checked against real prints
  visible          boolean not null default true,
  position         integer not null default 0,
  updated_at       timestamptz not null default now(),
  unique (organisation_id, slug)
);

create table if not exists public.sg_slices (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  file_hash        text not null,
  file_path        text,
  machine_slug     text not null,
  material         text not null,
  quality          text not null,
  infill_pct       integer not null,
  colours          integer not null default 1,
  status           text not null default 'done' check (status in ('done','failed')),
  print_seconds    integer,
  grams            numeric(10,2),
  size_mm          jsonb,                                -- {x, y, z}
  error            text,
  actual_seconds   integer,                              -- recorded after a real print, to validate
  actual_grams     numeric(10,2),
  created_at       timestamptz not null default now(),
  unique (organisation_id, file_hash, machine_slug, material, quality, infill_pct, colours)
);

-- ── Annual price review ───────────────────────────────────────────────────────────────────────────
create table if not exists public.sg_reviews (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  status           text not null default 'ready' check (status in ('ready','approved','rejected','failed')),
  summary          text,
  findings         jsonb not null default '[]'::jsonb,   -- [{topic, change_pct, explanation, sources:[{title,url}]}]
  proposals        jsonb not null default '[]'::jsonb,   -- [{key, label, from_cents, to_cents, reason, accepted}]
  version_id       uuid references public.sg_price_versions(id) on delete set null,
  created_by       uuid references public.users(id) default auth.uid(),
  created_at       timestamptz not null default now(),
  decided_by       uuid references public.users(id),
  decided_at       timestamptz
);

-- ── Security: staff read, managers change; the public side goes through the server only ──────────
do $$ declare t text; begin
  foreach t in array array['sg_categories','sg_subcategories','sg_products','sg_options','sg_price_versions','sg_prices','sg_quotes','sg_quote_lines','sg_machines','sg_slices','sg_reviews'] loop
    execute format('alter table public.%1$s enable row level security', t);
    execute format('drop policy if exists %1$s_select on public.%1$s', t);
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (public.is_org_staff(organisation_id))', t);
    execute format('drop policy if exists %1$s_write on public.%1$s', t);
    execute format('create policy %1$s_write on public.%1$s for all to authenticated using (public.is_org_manager(organisation_id)) with check (public.is_org_manager(organisation_id))', t);
  end loop;
end $$;

-- Photos for categories, products and options: public bucket, managers upload into their own folder
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('signage-media', 'signage-media', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "signage-media: managers upload" on storage.objects;
create policy "signage-media: managers upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'signage-media' and public.is_org_manager(public.try_uuid((storage.foldername(name))[1])));
drop policy if exists "signage-media: managers change" on storage.objects;
create policy "signage-media: managers change" on storage.objects for update to authenticated
  using (bucket_id = 'signage-media' and public.is_org_manager(public.try_uuid((storage.foldername(name))[1])));
drop policy if exists "signage-media: managers delete" on storage.objects;
create policy "signage-media: managers delete" on storage.objects for delete to authenticated
  using (bucket_id = 'signage-media' and public.is_org_manager(public.try_uuid((storage.foldername(name))[1])));
