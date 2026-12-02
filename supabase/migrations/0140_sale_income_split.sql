-- Business Sales: Xero income by account AND customer ("split", ref "accountCode|contactId"), so an income account
-- can be counted without some customers (e.g. 77 Coffee Beans without the Square deposits, already in from Square).
-- Additive only.
alter table public.sale_xero_income drop constraint if exists sale_xero_income_kind_check;
alter table public.sale_xero_income add constraint sale_xero_income_kind_check check (kind in ('account', 'contact', 'split'));
alter table public.sale_income add column if not exists exclude_refs jsonb not null default '[]'::jsonb;   -- contact ids left out of an account line
