-- Staging area for prospect leads from outside sources (e.g. an AI-generated list).
-- Rows here are research leads only: they never feed a campaign directly. A row is promoted
-- into sale_prospects / sale_prospect_contacts only after verification, and enrolment in a
-- campaign is always a separate, manual step.
create table if not exists public.sale_prospect_staging (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  batch text not null,                         -- e.g. 'chatgpt-2026-11-30'
  source_label text not null,                  -- where the lead came from
  row_no int not null,
  raw_name text not null,
  raw_location text,
  raw_email text,
  status text not null default 'PENDING_VERIFICATION'
    check (status in ('PENDING_VERIFICATION','VERIFIED','MANUAL_REVIEW','REJECTED','PROMOTED')),
  -- business verification
  business_status text not null default 'PENDING'
    check (business_status in ('PENDING','VERIFIED','MANUAL_REVIEW','NOT_A_ROASTER','NOT_FOUND','CLOSED','DUPLICATE')),
  operating boolean,
  roasts boolean,
  roast_evidence text,
  website text,
  website_valid boolean,
  website_http int,
  location text,
  location_evidence text,
  parent_company text,
  -- email verification
  email_status text not null default 'UNVERIFIED'
    check (email_status in ('UNVERIFIED','VERIFIED','CONFLICT','NOT_PUBLISHED','NONE')),
  email_domain text,
  mx_valid boolean,
  mx_hosts text,
  published_emails text[],                     -- every address the official site publishes
  email_source_url text,
  email_evidence text,
  -- lawful campaign eligibility (never enrols anyone by itself)
  campaign_eligibility text not null default 'NOT_ELIGIBLE'
    check (campaign_eligibility in ('NOT_ELIGIBLE','ELIGIBLE')),
  eligibility_reason text,
  -- reconciliation
  match_prospect_id uuid references public.sale_prospects(id) on delete set null,
  match_type text,                             -- email / domain / name
  duplicate_of uuid references public.sale_prospect_staging(id) on delete set null,
  pages_checked text[],
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organisation_id, batch, row_no)
);
create index if not exists sale_prospect_staging_org_batch on public.sale_prospect_staging (organisation_id, batch);

alter table public.sale_prospect_staging enable row level security;
drop policy if exists sale_prospect_staging_select on public.sale_prospect_staging;
create policy sale_prospect_staging_select on public.sale_prospect_staging for select to authenticated using (public.is_org_manager(organisation_id));
drop policy if exists sale_prospect_staging_insert on public.sale_prospect_staging;
create policy sale_prospect_staging_insert on public.sale_prospect_staging for insert to authenticated with check (public.is_org_manager(organisation_id));
drop policy if exists sale_prospect_staging_update on public.sale_prospect_staging;
create policy sale_prospect_staging_update on public.sale_prospect_staging for update to authenticated using (public.is_org_manager(organisation_id)) with check (public.is_org_manager(organisation_id));
drop policy if exists sale_prospect_staging_delete on public.sale_prospect_staging;
create policy sale_prospect_staging_delete on public.sale_prospect_staging for delete to authenticated using (public.is_org_manager(organisation_id));
