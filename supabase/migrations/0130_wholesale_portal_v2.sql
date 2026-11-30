-- 0130 — Wholesale portal, part 2: venues, staff ordering links, help tickets, equipment hire.
-- Nothing is removed. Customers never read these tables directly — their portal goes through the server with their link.

-- Venues: a customer can have several (e.g. Embrace's cafés), each can be delivered to another venue (e.g. everything
-- goes to their Canberra museum site). Orders and hired equipment can belong to a venue.
create table if not exists public.wholesale_venues (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  customer_id      uuid not null references public.wholesale_customers(id) on delete cascade,
  name             text not null,
  address1         text, address2 text, suburb text, state text, postcode text,
  delivery_instructions text,
  deliver_to       uuid references public.wholesale_venues(id) on delete set null,   -- null = deliver to this venue
  active           boolean not null default true,
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists wholesale_venues_customer_idx on public.wholesale_venues (customer_id, position);

alter table public.wholesale_orders
  add column if not exists venue_id uuid references public.wholesale_venues(id) on delete set null,
  add column if not exists kind text not null default 'order';
alter table public.wholesale_orders drop constraint if exists wholesale_orders_kind_check;
alter table public.wholesale_orders add constraint wholesale_orders_kind_check check (kind in ('order', 'hire'));

-- Staff ordering links: the customer shares ordering with their staff. Staff can order, see history and raise help
-- requests, but never see the contract. (The customer's own link stays wholesale_customers.order_token.)
create table if not exists public.wholesale_customer_access (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  customer_id      uuid not null references public.wholesale_customers(id) on delete cascade,
  name             text not null,
  token            text not null unique default encode(extensions.gen_random_bytes(32), 'hex'),
  role             text not null default 'staff' check (role in ('staff')),
  last_used_at     timestamptz,
  revoked_at       timestamptz,
  created_at       timestamptz not null default now()
);
create index if not exists wholesale_customer_access_customer_idx on public.wholesale_customer_access (customer_id);

-- Help requests: raised in the portal (often about an order), answered in the office — all messaging in the app.
create table if not exists public.wholesale_tickets (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  customer_id      uuid not null references public.wholesale_customers(id) on delete cascade,
  number           integer not null,
  order_id         uuid references public.wholesale_orders(id) on delete set null,
  venue_id         uuid references public.wholesale_venues(id) on delete set null,
  kind             text not null default 'other' check (kind in ('missing', 'damaged', 'wrong_quantity', 'wrong_item', 'quality', 'equipment', 'other')),
  subject          text not null,
  status           text not null default 'open' check (status in ('open', 'waiting_customer', 'resolved')),
  raised_by        text,
  access_id        uuid references public.wholesale_customer_access(id) on delete set null,
  office_unread    boolean not null default true,
  customer_unread  boolean not null default false,
  last_message_at  timestamptz not null default now(),
  resolved_at      timestamptz,
  created_at       timestamptz not null default now(),
  unique (organisation_id, number)
);
create index if not exists wholesale_tickets_org_idx on public.wholesale_tickets (organisation_id, status, last_message_at desc);
create index if not exists wholesale_tickets_customer_idx on public.wholesale_tickets (customer_id, last_message_at desc);

create table if not exists public.wholesale_ticket_messages (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  ticket_id        uuid not null references public.wholesale_tickets(id) on delete cascade,
  author_kind      text not null check (author_kind in ('customer', 'staff', 'system')),
  author_name      text,
  author_id        uuid references public.users(id) on delete set null,
  body             text not null,
  created_at       timestamptz not null default now()
);
create index if not exists wholesale_ticket_messages_ticket_idx on public.wholesale_ticket_messages (ticket_id, created_at);

-- Equipment hire: charged weekly (rate ex GST, GST added) from the start date until returned, on a weekly hire invoice
-- (a wholesale_orders row with kind = 'hire'). billed_through = the last day already invoiced.
create table if not exists public.wholesale_hires (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  customer_id      uuid not null references public.wholesale_customers(id) on delete cascade,
  venue_id         uuid references public.wholesale_venues(id) on delete set null,
  item             text not null,
  serial           text,
  weekly_rate      numeric(10,2) not null check (weekly_rate >= 0),          -- ex GST
  start_date       date not null,
  returned_on      date,
  billed_through   date,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists wholesale_hires_customer_idx on public.wholesale_hires (customer_id);
create index if not exists wholesale_hires_open_idx on public.wholesale_hires (organisation_id) where returned_on is null;

do $$
declare t text;
begin
  foreach t in array array['wholesale_venues','wholesale_customer_access','wholesale_tickets','wholesale_ticket_messages','wholesale_hires'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_select', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_org_staff(organisation_id))', t || '_select', t);
    execute format('drop policy if exists %I on public.%I', t || '_insert', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_org_staff(organisation_id))', t || '_insert', t);
    execute format('drop policy if exists %I on public.%I', t || '_update', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_org_staff(organisation_id)) with check (public.is_org_staff(organisation_id))', t || '_update', t);
    execute format('drop policy if exists %I on public.%I', t || '_delete', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_org_manager(organisation_id))', t || '_delete', t);
  end loop;
end $$;

-- Card on file: card customers save a card in their portal; each order charges it straight away, and the order is only
-- placed when the charge succeeds. Customers on an approved account (payment_mode = 'invoice') aren't charged.
alter table public.wholesale_customers
  add column if not exists stripe_customer_id text,
  add column if not exists card_payment_method text,
  add column if not exists card_brand text,
  add column if not exists card_last4 text,
  add column if not exists card_exp text,
  add column if not exists card_saved_at timestamptz;

-- Friendly web address per customer: eventureos.com.au/<business>/<slug> (and <business domain>/wholesale/<slug>)
alter table public.wholesale_customers add column if not exists slug text;
create unique index if not exists wholesale_customers_slug_idx on public.wholesale_customers (organisation_id, slug) where slug is not null;
-- Start everyone off with their name, letters and numbers only (e.g. "Royal Canberra Golf Club" → royalcanberragolfclub);
-- repeats get a number on the end. Changeable on the customer's Details tab.
with s as (
  select id, organisation_id, left(regexp_replace(lower(name), '[^a-z0-9]+', '', 'g'), 40) as b from public.wholesale_customers where slug is null
), r as (
  select id, b, row_number() over (partition by organisation_id, b order by created_at, id) as n
  from s join public.wholesale_customers w using (id, organisation_id) where length(b) >= 2
)
update public.wholesale_customers w set slug = case when r.n = 1 then r.b else r.b || r.n end from r where w.id = r.id;
