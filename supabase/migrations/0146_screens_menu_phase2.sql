-- 0146 — Screens Phase 2: menu mode, image playlist, clock overlay, QR code block.
--
-- Builds on 0143 (screens + history) and 0145 (rotation). Adds:
--  • per-screen `mode` toggle — "image" (what we had) or "menu" (data-driven menu board)
--  • a playlist table so image mode can rotate through several images instead of just one
--  • a menu structure (menu → sections → items) with multi-price (S/R/L) support and a flat-price
--    escape hatch, so the two Bean Culture menu boards can show live prices without re-uploading art
--  • a one-off clock overlay and one-off QR code block per screen — small quality-of-life features
--    that the viewer renders over whichever mode is active
--
-- Bumps `screens.updated_at` whenever any dependent row (menu/section/item/playlist) changes, so the
-- viewer's existing poll freshness key picks the change up on the next tick without a page reload.

-- ── Screens: new columns ─────────────────────────────────────────────────────────────────────────
alter table public.screens
  add column if not exists mode text not null default 'image'
    check (mode in ('image', 'menu')),
  add column if not exists show_clock boolean not null default false,
  add column if not exists clock_timezone text not null default 'Australia/Sydney',
  add column if not exists qr_url text,
  add column if not exists qr_label text,
  add column if not exists qr_position text not null default 'bottom-right'
    check (qr_position in ('bottom-right','bottom-left','top-right','top-left'));

-- ── Image playlist (used when mode = 'image' and there's more than one image) ─────────────────────
create table if not exists public.screen_playlist (
  id               uuid primary key default gen_random_uuid(),
  screen_id        uuid not null references public.screens(id) on delete cascade,
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  image_url        text not null,
  duration_ms      integer not null default 10000 check (duration_ms between 2000 and 300000),
  position         integer not null default 0,
  created_at       timestamptz not null default now()
);
create index if not exists idx_screen_playlist_screen on public.screen_playlist(screen_id, position);
create index if not exists idx_screen_playlist_org on public.screen_playlist(organisation_id);

-- ── Menu tables (used when mode = 'menu') ────────────────────────────────────────────────────────
-- One menu per screen (or zero); keyed by screen_id so joining from the viewer is a single query.
create table if not exists public.screen_menus (
  id               uuid primary key default gen_random_uuid(),
  screen_id        uuid not null unique references public.screens(id) on delete cascade,
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  heading          text,                                            -- optional top-of-board title
  footer_note      text,                                            -- small note at the bottom
  show_sizes       boolean not null default true,                   -- show S/R/L price columns
  size_labels      text[] not null default array['S','R','L'],      -- labels for the three price cols
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists idx_screen_menus_org on public.screen_menus(organisation_id);

create table if not exists public.menu_sections (
  id               uuid primary key default gen_random_uuid(),
  menu_id          uuid not null references public.screen_menus(id) on delete cascade,
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  title            text not null,
  subtitle         text,
  position         integer not null default 0,
  column_index     smallint not null default 0 check (column_index in (0, 1)),  -- left/right column
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists idx_menu_sections_menu on public.menu_sections(menu_id, column_index, position);
create index if not exists idx_menu_sections_org on public.menu_sections(organisation_id);

create table if not exists public.menu_items (
  id               uuid primary key default gen_random_uuid(),
  section_id       uuid not null references public.menu_sections(id) on delete cascade,
  organisation_id  uuid not null references public.organisations(id) on delete cascade,
  name             text not null,
  subtitle         text,                              -- "with oat milk" etc.
  price_small      numeric(10,2),                     -- any of these may be null; renderer picks the right display
  price_regular    numeric(10,2),
  price_large      numeric(10,2),
  flat_price       numeric(10,2),                     -- escape hatch for items with no size variants
  position         integer not null default 0,
  is_featured      boolean not null default false,    -- highlighted (badge + accent border)
  is_sold_out      boolean not null default false,    -- shown struck-through
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists idx_menu_items_section on public.menu_items(section_id, position);
create index if not exists idx_menu_items_org on public.menu_items(organisation_id);

-- ── updated_at + "poke screen when menu changes" triggers ────────────────────────────────────────
-- Reuse the pattern from screens_touch() so the viewer's poll freshness key (which reads
-- screens.updated_at) changes whenever any dependent row changes. That way editing a price on the
-- phone makes the TV update within one poll (~7s) without any extra signalling.
create or replace function public.screen_menus_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists trg_screen_menus_touch on public.screen_menus;
create trigger trg_screen_menus_touch before update on public.screen_menus
  for each row execute function public.screen_menus_touch();

create or replace function public.menu_sections_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists trg_menu_sections_touch on public.menu_sections;
create trigger trg_menu_sections_touch before update on public.menu_sections
  for each row execute function public.menu_sections_touch();

create or replace function public.menu_items_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists trg_menu_items_touch on public.menu_items;
create trigger trg_menu_items_touch before update on public.menu_items
  for each row execute function public.menu_items_touch();

-- One function used by every dependent table to poke the owning screen.
create or replace function public.bump_screen_from_menu() returns trigger language plpgsql set search_path = '' as $$
declare
  v_screen_id uuid;
begin
  if tg_table_name = 'screen_menus' then
    v_screen_id := coalesce(new.screen_id, old.screen_id);
  elsif tg_table_name = 'menu_sections' then
    select m.screen_id into v_screen_id from public.screen_menus m
     where m.id = coalesce(new.menu_id, old.menu_id);
  elsif tg_table_name = 'menu_items' then
    select m.screen_id into v_screen_id
      from public.menu_sections s
      join public.screen_menus m on m.id = s.menu_id
     where s.id = coalesce(new.section_id, old.section_id);
  elsif tg_table_name = 'screen_playlist' then
    v_screen_id := coalesce(new.screen_id, old.screen_id);
  end if;
  if v_screen_id is not null then
    update public.screens set updated_at = now() where id = v_screen_id;
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_bump_screen_from_menu_root on public.screen_menus;
create trigger trg_bump_screen_from_menu_root after insert or update or delete on public.screen_menus
  for each row execute function public.bump_screen_from_menu();

drop trigger if exists trg_bump_screen_from_menu_sections on public.menu_sections;
create trigger trg_bump_screen_from_menu_sections after insert or update or delete on public.menu_sections
  for each row execute function public.bump_screen_from_menu();

drop trigger if exists trg_bump_screen_from_menu_items on public.menu_items;
create trigger trg_bump_screen_from_menu_items after insert or update or delete on public.menu_items
  for each row execute function public.bump_screen_from_menu();

drop trigger if exists trg_bump_screen_from_playlist on public.screen_playlist;
create trigger trg_bump_screen_from_playlist after insert or update or delete on public.screen_playlist
  for each row execute function public.bump_screen_from_menu();

-- ── Row-level security ──────────────────────────────────────────────────────────────────────────
alter table public.screen_menus enable row level security;
alter table public.menu_sections enable row level security;
alter table public.menu_items enable row level security;
alter table public.screen_playlist enable row level security;

-- All four tables follow the same pattern as screens: org team reads/writes, owner/admin/manager deletes.
-- Menu items/sections are small bookkeeping — let any team member delete them (same as insert) so a
-- barista can remove a sold-out line item without needing manager rights.

-- screen_menus
drop policy if exists screen_menus_select on public.screen_menus;
create policy screen_menus_select on public.screen_menus for select to authenticated
  using (public.is_org_team(organisation_id));
drop policy if exists screen_menus_insert on public.screen_menus;
create policy screen_menus_insert on public.screen_menus for insert to authenticated
  with check (public.is_org_team(organisation_id));
drop policy if exists screen_menus_update on public.screen_menus;
create policy screen_menus_update on public.screen_menus for update to authenticated
  using (public.is_org_team(organisation_id))
  with check (public.is_org_team(organisation_id));
drop policy if exists screen_menus_delete on public.screen_menus;
create policy screen_menus_delete on public.screen_menus for delete to authenticated
  using (public.has_org_role(organisation_id, array['owner','admin','manager']::public.org_role[]));

-- menu_sections
drop policy if exists menu_sections_select on public.menu_sections;
create policy menu_sections_select on public.menu_sections for select to authenticated
  using (public.is_org_team(organisation_id));
drop policy if exists menu_sections_insert on public.menu_sections;
create policy menu_sections_insert on public.menu_sections for insert to authenticated
  with check (public.is_org_team(organisation_id));
drop policy if exists menu_sections_update on public.menu_sections;
create policy menu_sections_update on public.menu_sections for update to authenticated
  using (public.is_org_team(organisation_id))
  with check (public.is_org_team(organisation_id));
drop policy if exists menu_sections_delete on public.menu_sections;
create policy menu_sections_delete on public.menu_sections for delete to authenticated
  using (public.is_org_team(organisation_id));

-- menu_items
drop policy if exists menu_items_select on public.menu_items;
create policy menu_items_select on public.menu_items for select to authenticated
  using (public.is_org_team(organisation_id));
drop policy if exists menu_items_insert on public.menu_items;
create policy menu_items_insert on public.menu_items for insert to authenticated
  with check (public.is_org_team(organisation_id));
drop policy if exists menu_items_update on public.menu_items;
create policy menu_items_update on public.menu_items for update to authenticated
  using (public.is_org_team(organisation_id))
  with check (public.is_org_team(organisation_id));
drop policy if exists menu_items_delete on public.menu_items;
create policy menu_items_delete on public.menu_items for delete to authenticated
  using (public.is_org_team(organisation_id));

-- screen_playlist
drop policy if exists screen_playlist_select on public.screen_playlist;
create policy screen_playlist_select on public.screen_playlist for select to authenticated
  using (public.is_org_team(organisation_id));
drop policy if exists screen_playlist_insert on public.screen_playlist;
create policy screen_playlist_insert on public.screen_playlist for insert to authenticated
  with check (public.is_org_team(organisation_id));
drop policy if exists screen_playlist_update on public.screen_playlist;
create policy screen_playlist_update on public.screen_playlist for update to authenticated
  using (public.is_org_team(organisation_id))
  with check (public.is_org_team(organisation_id));
drop policy if exists screen_playlist_delete on public.screen_playlist;
create policy screen_playlist_delete on public.screen_playlist for delete to authenticated
  using (public.is_org_team(organisation_id));
