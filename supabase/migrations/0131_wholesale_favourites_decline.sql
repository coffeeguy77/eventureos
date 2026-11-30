-- 0131 — Wholesale: customer favourites and signed declines. Nothing removed.
-- favourites: {"add": [product ids the customer starred], "hide": [default favourites they removed]}.
--   The business's default favourites live in organisations.settings.wholesale.default_favourites.
-- declined_signature: when a customer declines a renewal offer, their signature (same shape as customer_signature).
alter table public.wholesale_customers add column if not exists favourites jsonb not null default '{}'::jsonb;
alter table public.wholesale_contracts add column if not exists declined_signature jsonb;
