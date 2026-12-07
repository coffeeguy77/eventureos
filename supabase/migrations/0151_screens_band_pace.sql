-- Bottom band ticker speed as a steady pace (1-10) instead of "seconds per loop".
-- Seconds-per-loop made long news lists race across the screen; pace keeps the same reading speed
-- whatever the number of headlines. Pace n moves the text 2n% of the band's width per second.
-- band_ticker_speed_s is kept (unused by the viewer now) for backwards compatibility.
alter table public.screens
  add column if not exists band_ticker_pace smallint not null default 3;

alter table public.screens
  add constraint screens_band_ticker_pace_bounds check (band_ticker_pace between 1 and 10);

comment on column public.screens.band_ticker_pace is 'News ticker pace 1 (very slow) to 10 (fast). Pace n = 2n% of the band width per second. Default 3.';
