-- 0149 — Secret Santa events.
--
-- Office/team gift exchange. Admin creates an event (name, budget, exchange date), adds people by
-- name + email, each person gets a unique link to RSVP and share gift ideas, admin runs the draw,
-- and every participant gets an email with their assignment + their recipient's wishlist.
--
-- Tables:
--   secret_santa_events       — one per celebration (an org can run more than one; a Christmas Day
--                               one and a birthday one, say). Holds the overall settings and the
--                               moment the draw happened.
--   secret_santa_participants — one row per invitee. Carries the assignment and the invite token.

create table if not exists public.secret_santa_events (
  id                 uuid primary key default gen_random_uuid(),
  organisation_id    uuid not null references public.organisations(id) on delete cascade,
  name               text not null,
  budget_cents       integer not null default 5000 check (budget_cents >= 0),
  currency           text not null default 'AUD',
  exchange_date      date,
  rsvp_deadline      timestamptz,
  message            text,                              -- admin's intro text in the invite email
  drawn_at           timestamptz,                       -- when the draw happened (null = not drawn)
  created_by         uuid references public.users(id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists idx_secret_santa_events_org on public.secret_santa_events(organisation_id, created_at desc);

create table if not exists public.secret_santa_participants (
  id                   uuid primary key default gen_random_uuid(),
  event_id             uuid not null references public.secret_santa_events(id) on delete cascade,
  organisation_id      uuid not null references public.organisations(id) on delete cascade,
  name                 text not null,
  email                text not null,
  -- Unguessable URL token. Hex rather than base64url so it works on older Postgres versions.
  token                text not null unique default encode(gen_random_bytes(16), 'hex'),
  wishlist             text,                            -- interests, allergies, favourite colours
  assigned_to_id       uuid references public.secret_santa_participants(id) on delete set null,
  invited_at           timestamptz,
  rsvp_at              timestamptz,                     -- opened the link + confirmed participation
  wishlist_updated_at  timestamptz,
  removed_at           timestamptz,                     -- soft-remove (so draws before removal keep working)
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (event_id, email)
);
create index if not exists idx_secret_santa_participants_event on public.secret_santa_participants(event_id);
create index if not exists idx_secret_santa_participants_token on public.secret_santa_participants(token);
create index if not exists idx_secret_santa_participants_org on public.secret_santa_participants(organisation_id);

-- updated_at triggers
create or replace function public.secret_santa_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_secret_santa_events_touch on public.secret_santa_events;
create trigger trg_secret_santa_events_touch before update on public.secret_santa_events
  for each row execute function public.secret_santa_touch();

drop trigger if exists trg_secret_santa_participants_touch on public.secret_santa_participants;
create trigger trg_secret_santa_participants_touch before update on public.secret_santa_participants
  for each row execute function public.secret_santa_touch();

-- Row-level security — org team reads + writes; owner/admin/manager deletes. Matches the module
-- pattern used everywhere else in EventureOS.
alter table public.secret_santa_events enable row level security;
alter table public.secret_santa_participants enable row level security;

drop policy if exists secret_santa_events_select on public.secret_santa_events;
create policy secret_santa_events_select on public.secret_santa_events for select to authenticated
  using (public.is_org_team(organisation_id));
drop policy if exists secret_santa_events_insert on public.secret_santa_events;
create policy secret_santa_events_insert on public.secret_santa_events for insert to authenticated
  with check (public.is_org_team(organisation_id));
drop policy if exists secret_santa_events_update on public.secret_santa_events;
create policy secret_santa_events_update on public.secret_santa_events for update to authenticated
  using (public.is_org_team(organisation_id))
  with check (public.is_org_team(organisation_id));
drop policy if exists secret_santa_events_delete on public.secret_santa_events;
create policy secret_santa_events_delete on public.secret_santa_events for delete to authenticated
  using (public.has_org_role(organisation_id, array['owner','admin','manager']::public.org_role[]));

drop policy if exists secret_santa_participants_select on public.secret_santa_participants;
create policy secret_santa_participants_select on public.secret_santa_participants for select to authenticated
  using (public.is_org_team(organisation_id));
drop policy if exists secret_santa_participants_insert on public.secret_santa_participants;
create policy secret_santa_participants_insert on public.secret_santa_participants for insert to authenticated
  with check (public.is_org_team(organisation_id));
drop policy if exists secret_santa_participants_update on public.secret_santa_participants;
create policy secret_santa_participants_update on public.secret_santa_participants for update to authenticated
  using (public.is_org_team(organisation_id))
  with check (public.is_org_team(organisation_id));
drop policy if exists secret_santa_participants_delete on public.secret_santa_participants;
create policy secret_santa_participants_delete on public.secret_santa_participants for delete to authenticated
  using (public.is_org_team(organisation_id));
