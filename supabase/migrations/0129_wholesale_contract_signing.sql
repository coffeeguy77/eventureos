-- 0129 — Digital supply agreements: the customer reads and signs in their ordering portal (draw with a finger or type
-- their name); the business countersigns in the office. Nothing is removed — paper-copy uploads (document_path) still work.
--
--  status        adds 'sent' — shared with the customer for signing, not yet signed by both sides
--  schedule      the Schedule for this customer: {rows:[{label,value}], products:[{name,price}], notes_md}
--  guarantor_required  a guarantor signs as well as the customer
--  agreement_md / agreement_hash  the exact agreement text, frozen at the first signature (sha256 of agreement_md)
--  *_signature   {name, position, email, method ('draw'|'type'), image (PNG data URL when drawn), at, ip, ua, hash}
--  sent_at       when it was sent for signing
--
-- The organisation's standard wording lives in organisations.settings.wholesale.agreement {intro_md, terms_md, row_labels}.
-- RLS is unchanged (0127): staff read, managers write; the customer side goes through the server with their private link.

alter table public.wholesale_contracts drop constraint if exists wholesale_contracts_status_check;
alter table public.wholesale_contracts add constraint wholesale_contracts_status_check check (status in ('draft', 'sent', 'active', 'ended'));

alter table public.wholesale_contracts
  add column if not exists schedule            jsonb not null default '{}'::jsonb,
  add column if not exists guarantor_required  boolean not null default false,
  add column if not exists agreement_md        text,
  add column if not exists agreement_hash      text,
  add column if not exists sent_at             timestamptz,
  add column if not exists customer_signature  jsonb,
  add column if not exists supplier_signature  jsonb,
  add column if not exists guarantor_signature jsonb;
