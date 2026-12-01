-- 0133 — Wholesale: courier tracking on posted orders, and who placed the order (their invoice goes to them too). Nothing removed.
alter table public.wholesale_orders
  add column if not exists tracking_carrier text,
  add column if not exists tracking_number  text,
  add column if not exists tracking_url     text,
  add column if not exists shipped_at       date,
  add column if not exists ordered_by_name  text,
  add column if not exists ordered_by_email text,
  add column if not exists invoice_sent_at  timestamptz;
-- Email the tax invoice (PDF) with each order, to the account's email(s) and the person who ordered (off by default)
alter table public.wholesale_customers add column if not exists email_invoice boolean not null default false;
