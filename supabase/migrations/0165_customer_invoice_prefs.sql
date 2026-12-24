-- How a client's accounts-payable team needs invoices: plain black-and-white PDF (OCR systems), the address invoices go to, and who to mark them for.
alter table public.customers add column if not exists invoice_prefs jsonb not null default '{}'::jsonb;
comment on column public.customers.invoice_prefs is '{ plain: boolean, ap_email: text, attention: text } - accounts-payable invoice format for this client';
