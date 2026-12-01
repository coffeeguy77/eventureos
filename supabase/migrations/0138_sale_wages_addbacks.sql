-- Business Sales: expenses can count as wages (e.g. staff paid outside payroll) and carry the seller's own label
-- (e.g. "Rent", "Chef"); crew lines and expenses can be marked as addbacks (a cost a buyer wouldn't have —
-- a job they'd do themselves, the owner's car). Additive only.
alter table public.sale_expenses drop constraint if exists sale_expenses_kind_check;
alter table public.sale_expenses add constraint sale_expenses_kind_check check (kind in ('cogs', 'wages', 'overhead'));
alter table public.sale_expenses add column if not exists label text;
alter table public.sale_expenses add column if not exists addback boolean not null default false;
alter table public.sale_staff add column if not exists addback boolean not null default false;
