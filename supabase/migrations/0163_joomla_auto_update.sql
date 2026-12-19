-- Joomla sites can be kept on the newest release of their own major version automatically (never a new major version).
-- auto_core: the per-site switch. auto_core_at: when it was last looked at. auto_core_note: what happened, in plain words.
alter table public.website_connectors
  add column if not exists auto_core boolean not null default false,
  add column if not exists auto_core_at timestamptz,
  add column if not exists auto_core_note text;
