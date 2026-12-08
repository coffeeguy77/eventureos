-- Optional logo image for the news source, shown as a small round badge in place of the
-- text label so headlines get more room. Uploaded by the business to the screens bucket.
alter table public.screens add column if not exists band_news_logo_url text;
comment on column public.screens.band_news_logo_url is 'Uploaded news source logo (screens bucket) shown instead of the text label in the bottom band.';
