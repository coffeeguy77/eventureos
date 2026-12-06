-- 0143 — Screens: self-hosted digital signage. One business (tenant) manages its own TV screens; each screen
-- shows a full-screen image that staff upload from phone or desktop. A cheap Linux mini-PC in each venue runs
-- Chromium in kiosk mode pointed at /k/<token>, which polls for image changes and swaps smoothly.
--
-- Replaces per-screen SaaS subscriptions (Mandoe etc). Multi-tenant from day one; every row is scoped by
-- organisation_id and protected with RLS. Images live in the `screens` storage bucket, folder-keyed by
-- organisation_id. Managers/staff can push updates (the barista behind the counter can refresh a menu);
-- customers can't.

-- ── Screens ──────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.screens (
  id                 uuid primary key default gen_random_uuid(),
  organisation_id    uuid not null references public.organisations(id) on delete cascade,
  name               text not null,                                                   -- "Menu Board Left", "Front Counter", etc
  orientation        text not null default 'landscape'
                     check (orientation in ('landscape', 'portrait')),
  -- Unguessable path segment used in the public viewer URL (/k/<token>). Rotatable if ever leaked.
  -- Using hex (not base64url) so it works on older Postgres versions too.
  token              text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  current_image_url  text,                                                            -- storage public URL
  current_uploaded_at timestamptz,
  current_uploaded_by uuid references public.users(id) on delete set null,
  position           integer not null default 0,
  notes              text,                                                            -- staff notes (which TV this is, etc)
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists idx_screens_org   on public.screens(organisation_id, position, created_at);
create index if not exists idx_screens_token on public.screens(token);

-- ── History (one row per upload — lets staff roll back) ──────────────────────────────────────────
create table if not exists public.screen_history (
  id                 uuid primary key default gen_random_uuid(),
  screen_id          uuid not null references public.screens(id) on delete cascade,
  organisation_id    uuid not null references public.organisations(id) on delete cascade,
  image_url          text not null,
  uploaded_at        timestamptz not null default now(),
  uploaded_by        uuid references public.users(id) on delete set null,
  caption            text
);
create index if not exists idx_screen_history_screen on public.screen_history(screen_id, uploaded_at desc);
create index if not exists idx_screen_history_org    on public.screen_history(organisation_id, uploaded_at desc);

-- ── Triggers: keep updated_at fresh, and write a history row on every current_image_url change ───
create or replace function public.screens_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists trg_screens_touch on public.screens;
create trigger trg_screens_touch before update on public.screens
  for each row execute function public.screens_touch();

create or replace function public.screens_record_history() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.current_image_url is not null
     and new.current_image_url <> coalesce(old.current_image_url, '') then
    insert into public.screen_history (screen_id, organisation_id, image_url, uploaded_at, uploaded_by)
      values (new.id, new.organisation_id, new.current_image_url,
              coalesce(new.current_uploaded_at, now()), new.current_uploaded_by);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_screens_history on public.screens;
create trigger trg_screens_history after update of current_image_url on public.screens
  for each row execute function public.screens_record_history();

-- ── Row-level security ──────────────────────────────────────────────────────────────────────────
alter table public.screens enable row level security;
alter table public.screen_history enable row level security;

-- Any team member of the org can read; managers+/staff can write (so the barista can push a menu).
drop policy if exists screens_select on public.screens;
create policy screens_select on public.screens for select to authenticated
  using (public.is_org_team(organisation_id));

drop policy if exists screens_insert on public.screens;
create policy screens_insert on public.screens for insert to authenticated
  with check (public.is_org_team(organisation_id));

drop policy if exists screens_update on public.screens;
create policy screens_update on public.screens for update to authenticated
  using (public.is_org_team(organisation_id))
  with check (public.is_org_team(organisation_id));

drop policy if exists screens_delete on public.screens;
create policy screens_delete on public.screens for delete to authenticated
  using (public.has_org_role(organisation_id, array['owner','admin','manager']::public.org_role[]));

drop policy if exists screen_history_select on public.screen_history;
create policy screen_history_select on public.screen_history for select to authenticated
  using (public.is_org_team(organisation_id));

drop policy if exists screen_history_insert on public.screen_history;
create policy screen_history_insert on public.screen_history for insert to authenticated
  with check (public.is_org_team(organisation_id));

drop policy if exists screen_history_delete on public.screen_history;
create policy screen_history_delete on public.screen_history for delete to authenticated
  using (public.has_org_role(organisation_id, array['owner','admin','manager']::public.org_role[]));

-- Public viewer endpoint uses the service role to read screens by token, not the authenticated client,
-- so no public SELECT policy is needed here.

-- ── Storage bucket for screen images ─────────────────────────────────────────────────────────────
-- Public read URLs are what the Chromium kiosk requests; writes are gated to org team members.
-- Path layout: screens/<org_id>/<timestamp>-<random>.<ext>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('screens', 'screens', true, 10485760, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "screens: team member list own org" on storage.objects;
create policy "screens: team member list own org" on storage.objects for select to authenticated
  using (bucket_id = 'screens' and public.is_org_team(public.try_uuid((storage.foldername(name))[1])));

drop policy if exists "screens: team member upload" on storage.objects;
create policy "screens: team member upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'screens' and public.is_org_team(public.try_uuid((storage.foldername(name))[1])));

drop policy if exists "screens: team member update" on storage.objects;
create policy "screens: team member update" on storage.objects for update to authenticated
  using (bucket_id = 'screens' and public.is_org_team(public.try_uuid((storage.foldername(name))[1])))
  with check (bucket_id = 'screens' and public.is_org_team(public.try_uuid((storage.foldername(name))[1])));

drop policy if exists "screens: manager delete" on storage.objects;
create policy "screens: manager delete" on storage.objects for delete to authenticated
  using (bucket_id = 'screens'
         and public.has_org_role(public.try_uuid((storage.foldername(name))[1]),
                                 array['owner','admin','manager']::public.org_role[]));
