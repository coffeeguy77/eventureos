-- ─────────────────────────────────────────────────────────────────────────────────────────────────
-- Bottom band on each screen — a strip pinned to the bottom edge showing weather, temperature and
-- local news (or any RSS feed). Admin picks the height (50-75mm feel on a 32" portrait TV) and what
-- to show. Theme-aware colours; renders inside the viewer, not as a separate layer.
-- ─────────────────────────────────────────────────────────────────────────────────────────────────

alter table public.screens
  add column if not exists band_enabled boolean not null default false,
  add column if not exists band_height_pct smallint not null default 8,           -- % of stage height, 4-14
  add column if not exists band_show_weather boolean not null default true,
  add column if not exists band_show_clock boolean not null default false,
  add column if not exists band_news_source text,                                  -- preset key or 'custom'
  add column if not exists band_news_custom_url text,                              -- used when source='custom'
  add column if not exists band_ticker_speed_s smallint not null default 40;       -- seconds per loop, 20-120

-- Light bounds for sanity. Kept as checks so bad inputs from the admin UI get rejected at DB level.
alter table public.screens
  add constraint screens_band_height_pct_bounds
    check (band_height_pct between 4 and 14),
  add constraint screens_band_ticker_speed_bounds
    check (band_ticker_speed_s between 20 and 120);

-- No index needed — this is read with the rest of the row on every viewer poll. Updated_at trigger
-- from the parent 0143 migration already fires on any column change here.

comment on column public.screens.band_enabled is 'Whether the bottom info band is visible on this screen.';
comment on column public.screens.band_height_pct is 'Band height as a percent of the stage height (4-14, default 8 ≈ 60mm on a 32\" portrait TV).';
comment on column public.screens.band_news_source is 'Preset news feed key (abc_canberra, riotact, bom_act, abc_national, abc_business), or ''custom''.';
comment on column public.screens.band_news_custom_url is 'Custom RSS/Atom URL when band_news_source = ''custom''.';
comment on column public.screens.band_ticker_speed_s is 'Full-cycle seconds for the news ticker (20-120, default 40).';
