-- 0132 — Wholesale: purchase orders, posted orders, per-customer delivery fee, standing/standard orders. Nothing removed.

-- Purchase orders: the customer's current PO number (they or the business can update it), whether one is required to
-- order, and the PO on each order (printed on the invoice).
alter table public.wholesale_customers
  add column if not exists po_number text,
  add column if not exists requires_po boolean not null default false,
  -- delivery fee for this customer instead of the standard one (ex GST), e.g. $40 courier for posted orders
  add column if not exists freight_override numeric(10,2) check (freight_override is null or freight_override >= 0);
alter table public.wholesale_orders add column if not exists po_number text;

-- Posted orders: sent by courier as soon as they're received, not on the delivery run.
alter table public.wholesale_customers drop constraint if exists wholesale_customers_fulfilment_check;
alter table public.wholesale_customers add constraint wholesale_customers_fulfilment_check check (fulfilment in ('delivery', 'pickup', 'either', 'post'));
alter table public.wholesale_orders drop constraint if exists wholesale_orders_fulfilment_check;
alter table public.wholesale_orders add constraint wholesale_orders_fulfilment_check check (fulfilment in ('delivery', 'pickup', 'post'));

-- Standard and standing orders. A standard order is a saved order the customer places with one tap; when repeat_weeks
-- is set it's a standing order, placed automatically for each delivery day (next_date) and then every repeat_weeks.
create table if not exists public.wholesale_standing_orders (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  customer_id      uuid not null references public.wholesale_customers(id) on delete cascade,
  venue_id         uuid references public.wholesale_venues(id) on delete set null,
  name             text not null default 'Standard order',
  lines            jsonb not null default '[]'::jsonb,       -- [{product_id, quantity}]
  repeat_weeks     integer check (repeat_weeks is null or repeat_weeks between 1 and 12),
  next_date        date,
  active           boolean not null default true,
  note             text,
  last_order_id    uuid references public.wholesale_orders(id) on delete set null,
  last_error       text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists wholesale_standing_orders_customer_idx on public.wholesale_standing_orders (customer_id);
create index if not exists wholesale_standing_orders_due_idx on public.wholesale_standing_orders (next_date) where active and repeat_weeks is not null;
alter table public.wholesale_standing_orders enable row level security;
drop policy if exists wholesale_standing_orders_select on public.wholesale_standing_orders;
create policy wholesale_standing_orders_select on public.wholesale_standing_orders for select to authenticated using (public.is_org_staff(organisation_id));
drop policy if exists wholesale_standing_orders_insert on public.wholesale_standing_orders;
create policy wholesale_standing_orders_insert on public.wholesale_standing_orders for insert to authenticated with check (public.is_org_staff(organisation_id));
drop policy if exists wholesale_standing_orders_update on public.wholesale_standing_orders;
create policy wholesale_standing_orders_update on public.wholesale_standing_orders for update to authenticated using (public.is_org_staff(organisation_id)) with check (public.is_org_staff(organisation_id));
drop policy if exists wholesale_standing_orders_delete on public.wholesale_standing_orders;
create policy wholesale_standing_orders_delete on public.wholesale_standing_orders for delete to authenticated using (public.is_org_manager(organisation_id));
