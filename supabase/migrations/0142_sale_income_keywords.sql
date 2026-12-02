-- Business Sales: Xero income by keyword (e.g. every invoice line that says "coffee cart", whatever account it's
-- coded to). Additive only.
--  · sale_xero_income_lines: each income line of sales invoices, "receive money" bank transactions and sales credit
--    notes (revenue accounts only), ex GST, with its wording — refreshed with the rest of the Xero income.
--  · sale_income kind 'keyword': ref = the words to look for (in the line's description or the invoice reference).
create table if not exists public.sale_xero_income_lines (
  id               bigserial primary key,
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  doc_type         text not null,          -- invoice | bank | credit
  doc_id           text,
  doc_number       text,
  day              date not null,
  month            date not null,
  contact_id       text,
  contact_name     text,
  account_code     text not null,
  description      text,
  reference        text,
  amount           numeric(14,2) not null default 0
);
create index if not exists sale_xero_income_lines_org on public.sale_xero_income_lines (organisation_id, month);

alter table public.sale_xero_income_lines enable row level security;
drop policy if exists sale_xero_income_lines_select on public.sale_xero_income_lines;
create policy sale_xero_income_lines_select on public.sale_xero_income_lines for select to authenticated using (public.is_org_manager(organisation_id));
drop policy if exists sale_xero_income_lines_insert on public.sale_xero_income_lines;
create policy sale_xero_income_lines_insert on public.sale_xero_income_lines for insert to authenticated with check (public.is_org_manager(organisation_id));
drop policy if exists sale_xero_income_lines_delete on public.sale_xero_income_lines;
create policy sale_xero_income_lines_delete on public.sale_xero_income_lines for delete to authenticated using (public.is_org_manager(organisation_id));

alter table public.sale_income drop constraint if exists sale_income_kind_check;
alter table public.sale_income add constraint sale_income_kind_check check (kind in ('account', 'contact', 'keyword'));
