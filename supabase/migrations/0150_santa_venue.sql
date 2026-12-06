-- Secret Santa: where the party is (e.g. "Brindabella Hills Winery"), shown in the invite. Additive only.
alter table public.secret_santa_events add column if not exists venue text;
