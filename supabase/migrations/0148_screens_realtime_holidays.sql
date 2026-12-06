-- 0148 — Screens: public-holiday dayparting rules, realtime pulses, external feed-write API keys.
--
-- Adds three capabilities for the follow-up to Phases 2+3:
--
--  * Holiday rules on dayparted menus: respect_holidays (skip this menu on public holidays) and
--    holidays_only (this menu is public-holiday-only). Uses the existing public_holidays table
--    from the roster module — no new source of truth.
--
--  * Realtime pulses: short-lived messages (a new Square order, a roast event) that briefly
--    flash on every screen bound to the pulse's source. Writer inserts a row with a short TTL;
--    the viewer polls for live pulses, animates them, and lets them expire.
--
--  * External feed-write API keys: lets things that aren't EventureOS itself (Roastery OS, a
--    Zapier automation, a script the user writes) update live feeds + fire pulses without
--    needing Supabase auth. Each key is org-scoped and revocable.

-- ── Holiday rules on menus ──────────────────────────────────────────────────────────────────────
alter table public.screen_menus
  add column if not exists respect_holidays boolean not null default false,
  add column if not exists holidays_only boolean not null default false,
  -- Mutual exclusion: holidays_only implies respect_holidays doesn't matter — but we enforce that
  -- they're not both true at once to avoid a nonsense combination.
  add constraint screen_menus_holiday_check
    check (not (respect_holidays and holidays_only));

-- ── Pulses ──────────────────────────────────────────────────────────────────────────────────────
-- A pulse is a short-lived event any screen in the org can show. kind + source let the viewer
-- decide the look (new-order chime colour, roast event colour). message is the short label,
-- detail is the optional second line. expires_at controls when the pulse stops appearing
-- (default 8s from now, enough for one poll + fade).
create table if not exists public.screen_pulses (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  kind             text not null check (kind in ('order','roast','announcement','custom')),
  source           text,                                     -- "square", "giesen", "eventureos", …
  message          text not null,                            -- short label — shown big
  detail           text,                                     -- optional sub-line
  accent_color     text,                                     -- optional hex override
  screen_ids       uuid[] not null default '{}',             -- if empty: all screens in org
  created_at       timestamptz not null default now(),
  expires_at       timestamptz not null default now() + interval '8 seconds'
);
create index if not exists idx_screen_pulses_org_expires on public.screen_pulses(organisation_id, expires_at);

alter table public.screen_pulses enable row level security;

drop policy if exists screen_pulses_select on public.screen_pulses;
create policy screen_pulses_select on public.screen_pulses for select to authenticated
  using (public.is_org_team(organisation_id));

drop policy if exists screen_pulses_insert on public.screen_pulses;
create policy screen_pulses_insert on public.screen_pulses for insert to authenticated
  with check (public.is_org_team(organisation_id));

drop policy if exists screen_pulses_delete on public.screen_pulses;
create policy screen_pulses_delete on public.screen_pulses for delete to authenticated
  using (public.has_org_role(organisation_id, array['owner','admin','manager']::public.org_role[]));

-- A scheduled cron trims old pulses every 15 min so the table stays tiny.
-- Deliberately not calling pg_cron.schedule here (not all environments have it available on this
-- user). The service role deletes expired rows on the next write path anyway via loadLivePulses().

-- ── External feed-write API keys ────────────────────────────────────────────────────────────────
-- Each row is one API key scoped to one organisation. The secret is the key itself; store it
-- hashed (sha256-hex) and the first 8 chars in plaintext so the UI can show which key is which.
-- Writers call POST /api/screens/ingest with header `x-eventureos-key: <full key>`.
create table if not exists public.screen_feed_api_keys (
  id                uuid primary key default gen_random_uuid(),
  organisation_id   uuid not null references public.organisations(id) on delete cascade,
  label             text not null,                           -- "Roastery OS", "Zapier integration"
  key_prefix        text not null,                           -- first 10 chars, shown in UI
  key_hash          text not null,                           -- sha256 hex of the full key
  scopes            text[] not null default array['feeds:write','pulses:write'],
  created_by        uuid references public.users(id) on delete set null,
  created_at        timestamptz not null default now(),
  last_used_at      timestamptz,
  revoked_at        timestamptz
);
create index if not exists idx_screen_feed_api_keys_org on public.screen_feed_api_keys(organisation_id, revoked_at);
create index if not exists idx_screen_feed_api_keys_hash on public.screen_feed_api_keys(key_hash);

alter table public.screen_feed_api_keys enable row level security;

drop policy if exists screen_feed_api_keys_select on public.screen_feed_api_keys;
create policy screen_feed_api_keys_select on public.screen_feed_api_keys for select to authenticated
  using (public.is_org_team(organisation_id));

drop policy if exists screen_feed_api_keys_insert on public.screen_feed_api_keys;
create policy screen_feed_api_keys_insert on public.screen_feed_api_keys for insert to authenticated
  with check (public.has_org_role(organisation_id, array['owner','admin','manager']::public.org_role[]));

drop policy if exists screen_feed_api_keys_update on public.screen_feed_api_keys;
create policy screen_feed_api_keys_update on public.screen_feed_api_keys for update to authenticated
  using (public.has_org_role(organisation_id, array['owner','admin','manager']::public.org_role[]))
  with check (public.has_org_role(organisation_id, array['owner','admin','manager']::public.org_role[]));

drop policy if exists screen_feed_api_keys_delete on public.screen_feed_api_keys;
create policy screen_feed_api_keys_delete on public.screen_feed_api_keys for delete to authenticated
  using (public.has_org_role(organisation_id, array['owner','admin','manager']::public.org_role[]));
