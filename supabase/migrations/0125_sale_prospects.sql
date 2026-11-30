-- 0125: buyer prospecting for a business sale — one master record per business (a business can be in both research
-- passes: existing roasters and café/hospitality groups), its publicly listed contacts, the EOI campaigns (drafts until
-- approved) and the coffee consumption calculator's assumptions. Run in Supabase → SQL editor. Safe to run again.

create table if not exists public.sale_prospects (
  id                  uuid primary key default gen_random_uuid(),
  organisation_id     uuid not null references public.organisations(id) on delete cascade,
  dedupe_key          text not null,                       -- website domain, else the name in lower case — one record per business
  name                text not null,
  legal_name          text,
  abn                 text,
  parent_company      text,
  website             text,
  email               text,                                -- public business email, as published
  phone               text,
  head_office         text,
  state               text,                                -- head office state (NSW, ACT, VIC …)
  region              text,                                -- metro / regional area
  in_roaster_pass     boolean not null default false,      -- Pass 1: existing coffee roasters
  in_cafe_pass        boolean not null default false,      -- Pass 2: café chains and multi-site hospitality
  kind                text,                                -- e.g. specialty roaster, contract roaster, café chain, franchise group …
  classifications     text[] not null default '{}',        -- strategic buyer classifications
  rationale           text[] not null default '{}',        -- acquisition benefits that apply
  roaster             jsonb not null default '{}'::jsonb,  -- facilities, retail sites, wholesale, equipment, capacity, contract roasting, private label, markets
  cafe                jsonb not null default '{}'::jsonb,  -- brands, locations (AU/NSW/ACT), model, supplier, coffee brand, roasting, purchasing, expansion …
  estimate            jsonb not null default '{}'::jsonb,  -- calculator inputs for this business (estimates, never verified facts)
  suitability         smallint check (suitability between 1 and 5),
  high_priority       boolean not null default false,
  confidence          text not null default 'medium' check (confidence in ('high', 'medium', 'low')),
  needs_research      boolean not null default false,
  status              text not null default 'researched' check (status in ('researched', 'qualified', 'approved', 'contacted', 'interested', 'declined', 'excluded')),
  sources             jsonb not null default '[]'::jsonb,  -- [{ url, title }]
  notes               text,
  researched_at       timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create unique index if not exists sale_prospects_dedupe on public.sale_prospects (organisation_id, dedupe_key);
create index if not exists sale_prospects_org on public.sale_prospects (organisation_id, name);

create table if not exists public.sale_prospect_contacts (
  id                  uuid primary key default gen_random_uuid(),
  organisation_id     uuid not null references public.organisations(id) on delete cascade,
  prospect_id         uuid not null references public.sale_prospects(id) on delete cascade,
  name                text,
  role                text,
  email               text,
  phone               text,
  source_url          text,                                -- where the address is published
  verified            boolean not null default false,      -- checked on the business's own published page
  basis               text not null default 'published' check (basis in ('published', 'consented', 'other')),
  unsubscribe_token   text not null default encode(gen_random_bytes(18), 'hex'),
  unsubscribed_at     timestamptz,
  notes               text,
  created_at          timestamptz not null default now()
);
create index if not exists sale_prospect_contacts_p on public.sale_prospect_contacts (prospect_id);
create unique index if not exists sale_prospect_contacts_token on public.sale_prospect_contacts (unsubscribe_token);

create table if not exists public.sale_campaigns (
  id                  uuid primary key default gen_random_uuid(),
  organisation_id     uuid not null references public.organisations(id) on delete cascade,
  listing_id          uuid references public.sale_listings(id) on delete set null,
  key                 text not null,                       -- 'A' roasters, 'B' café & hospitality
  name                text not null,
  audience            text not null check (audience in ('roaster', 'cafe')),
  subject             text not null,
  body                text not null,
  sender_name         text,
  sender_details      text,                                -- who authorised it and how to reach them (Spam Act)
  status              text not null default 'draft' check (status in ('draft', 'approved', 'sent')),
  updated_at          timestamptz not null default now(),
  created_at          timestamptz not null default now()
);
create unique index if not exists sale_campaigns_key on public.sale_campaigns (organisation_id, key);

create table if not exists public.sale_research_settings (
  organisation_id     uuid primary key references public.organisations(id) on delete cascade,
  states              text[] not null default '{NSW,ACT}',
  calculator          jsonb not null default '{}'::jsonb,
  updated_at          timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['sale_prospects', 'sale_prospect_contacts', 'sale_campaigns', 'sale_research_settings'] loop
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
-- Unsubscribe links are handled on the server with the service role (no anonymous access).
