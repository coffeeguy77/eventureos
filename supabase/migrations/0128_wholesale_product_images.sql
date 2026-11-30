-- =====================================================================
-- 0128_wholesale_product_images.sql
--
-- Wholesale products: a photo for the customer's ordering page (public `branding` bucket URL), and "sold out" —
-- kept in the catalogue and shown to customers, but can't be ordered until it's switched off again.
-- Adds two columns; changes nothing that exists. Safe to run more than once.
-- =====================================================================
alter table public.wholesale_products add column if not exists image_url text;
alter table public.wholesale_products add column if not exists sold_out boolean not null default false;
