-- Measure Kit: Pergola Planner jobs save alongside Balustrade Plan and Deck Planner jobs.
alter table public.measure_jobs drop constraint if exists measure_jobs_kind_check;
alter table public.measure_jobs add constraint measure_jobs_kind_check check (kind in ('balustrade', 'deck', 'pergola'));
