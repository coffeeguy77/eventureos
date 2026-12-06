-- Calendar: a "delivery" entry — e.g. a coffee cart dropped off the day before its event (12–4pm), added and kept
-- in step automatically with the job. Additive only.
alter table public.calendar_events drop constraint if exists calendar_events_kind_check;
alter table public.calendar_events add constraint calendar_events_kind_check
  check (kind in ('event', 'site_visit', 'setup', 'hold', 'other', 'task', 'shift', 'meeting', 'delivery'));
