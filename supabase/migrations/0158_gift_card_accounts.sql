-- Gift card accounts: a business client (e.g. a company paying for its staff's coffee) has a Square gift card they
-- top up. They sign in to their own page (code by SMS or email) to see every use, who's using it, daily tallies,
-- top up (once or automatically) and get a monthly summary. Card activity is copied from Square.

create table if not exists public.giftcard_accounts (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  name text not null,
  slug text not null unique default replace(gen_random_uuid()::text, '-', ''),
  square_gift_card_id text,
  gan_last4 text,
  gan_hash text,                -- sha256 of the card number's digits, to sign in by card number
  balance_cents bigint,
  balance_at timestamptz,
  synced_at timestamptz,
  sync_error text,
  active boolean not null default true,
  monthly_email boolean not null default true,
  last_summary_month date,
  auto_topup boolean not null default false,
  auto_threshold_cents bigint,
  auto_amount_cents bigint,
  stripe_customer_id text,
  card_payment_method text, card_brand text, card_last4 text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists giftcard_accounts_gan on public.giftcard_accounts(organisation_id, gan_hash) where gan_hash is not null;

create table if not exists public.giftcard_contacts (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  account_id uuid not null references public.giftcard_accounts(id) on delete cascade,
  name text not null, email text, phone text,
  active boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists giftcard_contacts_account on public.giftcard_contacts(account_id);

create table if not exists public.giftcard_codes (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  contact_id uuid not null references public.giftcard_contacts(id) on delete cascade,
  hash text not null, channel text not null, attempts int not null default 0,
  expires_at timestamptz not null, used_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.giftcard_sessions (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  contact_id uuid not null references public.giftcard_contacts(id) on delete cascade,
  token_hash text not null unique, expires_at timestamptz not null, created_at timestamptz not null default now()
);

-- One row per Square gift card activity (spend, top-up, refund, adjustment)
create table if not exists public.giftcard_uses (
  id text primary key,          -- Square gift card activity id
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  account_id uuid not null references public.giftcard_accounts(id) on delete cascade,
  at timestamptz not null,
  type text not null,
  amount_cents bigint not null, -- negative = spent from the card
  balance_cents bigint,
  location_id text, payment_id text, order_id text,
  name text,                    -- the name on the order (pickup name, ticket name or Square customer)
  name_source text,
  items jsonb not null default '[]'::jsonb,
  signature text,               -- the order's items, to match orders without a name
  assigned_name text,           -- the client's own correction
  created_at timestamptz not null default now()
);
create index if not exists giftcard_uses_account_at on public.giftcard_uses(account_id, at desc);

-- The client's tidy-up: a name as it appears on orders → the person it really is
create table if not exists public.giftcard_names (
  account_id uuid not null references public.giftcard_accounts(id) on delete cascade,
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  raw text not null,            -- lower-cased name as it appears
  person text not null,         -- who it is ('' = ignore)
  primary key (account_id, raw)
);

create table if not exists public.giftcard_topups (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  account_id uuid not null references public.giftcard_accounts(id) on delete cascade,
  amount_cents bigint not null,
  auto boolean not null default false,
  status text not null default 'pending',  -- pending | paid | loaded | failed
  stripe_session_id text, stripe_payment_intent text unique,
  square_activity_id text, error text, by_name text,
  created_at timestamptz not null default now(), loaded_at timestamptz
);

do $$ declare t text; begin
  foreach t in array array['giftcard_accounts','giftcard_contacts','giftcard_codes','giftcard_sessions','giftcard_uses','giftcard_names','giftcard_topups'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_managers', t);
    -- managers see and manage it from the office; the client page uses the server (service role) after sign-in
    if t not in ('giftcard_codes','giftcard_sessions') then
      execute format('create policy %I on public.%I for all using (public.is_org_manager(organisation_id)) with check (public.is_org_manager(organisation_id))', t || '_managers', t);
    end if;
  end loop;
end $$;
