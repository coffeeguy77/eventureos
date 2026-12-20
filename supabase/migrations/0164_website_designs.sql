-- Site designs (themes) built through the Claude connector: the design's text files, and its images, kept with the website.
-- Reached only through the app's own server actions (owners, admins and managers), so Row Level Security is on with no policies.
create table if not exists public.website_designs (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  website_id uuid not null references public.websites(id) on delete cascade,
  name text not null check (name ~ '^[a-z][a-z0-9_]{1,39}$'),
  title text not null,
  version integer not null default 1,
  installed_version integer,
  installed_at timestamptz,
  files jsonb not null default '{}'::jsonb,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (website_id, name)
);
create table if not exists public.website_design_assets (
  id uuid primary key default gen_random_uuid(),
  design_id uuid not null references public.website_designs(id) on delete cascade,
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  path text not null,
  mime text not null,
  bytes integer not null,
  data text not null,
  created_at timestamptz not null default now(),
  unique (design_id, path)
);
create index if not exists website_designs_website_idx on public.website_designs (website_id);
alter table public.website_designs enable row level security;
alter table public.website_design_assets enable row level security;
