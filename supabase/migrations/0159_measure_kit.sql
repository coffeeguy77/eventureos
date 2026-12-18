-- Measure Kit (webculture.au/projects/measure-kit): jobs saved by people who sign in with an emailed code.
-- Each job belongs to the person who saved it and nobody else can read or change it.
create table if not exists public.measure_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ref text not null,                                  -- the job's id inside the tool
  kind text not null default 'balustrade' check (kind in ('balustrade')),
  name text not null default '' check (char_length(name) <= 200),
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) <= 200000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, ref),
  check (ref ~ '^[a-z0-9]{4,40}$')
);
create index if not exists measure_jobs_user on public.measure_jobs (user_id, updated_at desc);

alter table public.measure_jobs enable row level security;

drop policy if exists measure_jobs_own_select on public.measure_jobs;
drop policy if exists measure_jobs_own_insert on public.measure_jobs;
drop policy if exists measure_jobs_own_update on public.measure_jobs;
drop policy if exists measure_jobs_own_delete on public.measure_jobs;
create policy measure_jobs_own_select on public.measure_jobs for select to authenticated using (user_id = auth.uid());
create policy measure_jobs_own_insert on public.measure_jobs for insert to authenticated with check (user_id = auth.uid());
create policy measure_jobs_own_update on public.measure_jobs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy measure_jobs_own_delete on public.measure_jobs for delete to authenticated using (user_id = auth.uid());

-- A person can keep up to 200 jobs
create or replace function public.measure_jobs_limit() returns trigger language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from public.measure_jobs where user_id = new.user_id and ref = new.ref)
     and (select count(*) from public.measure_jobs where user_id = new.user_id) >= 200 then
    raise exception 'You have 200 saved jobs, which is the most allowed. Delete an old job to save a new one.';
  end if;
  return new;
end $$;
drop trigger if exists measure_jobs_limit on public.measure_jobs;
create trigger measure_jobs_limit before insert on public.measure_jobs for each row execute function public.measure_jobs_limit();
