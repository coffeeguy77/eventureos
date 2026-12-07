-- Space left under the bottom band for TVs that crop their edges (overscan). % of screen height, 0-10.
alter table public.screens add column if not exists band_safe_bottom_pct smallint not null default 0;
alter table public.screens add constraint screens_band_safe_bottom_bounds check (band_safe_bottom_pct between 0 and 10);
comment on column public.screens.band_safe_bottom_pct is 'Empty space under the bottom band (% of screen height) for TVs that overscan. 0-10, default 0.';
