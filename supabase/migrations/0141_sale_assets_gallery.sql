-- Business Sales: an asset for sale on its own (e.g. the food trailer) — no sales data; a photo gallery, specs and
-- documents such as the manufacturer's replacement quote. Gallery photos live in sale_listings.report_images
-- (already shown on the buyer page); specs, documents and the slideshow/walkthrough choice live in details / tour_settings.
-- Documents go in a PRIVATE bucket and buyers get short-lived signed links. Additive only.
alter table public.sale_units drop constraint if exists sale_units_kind_check;
alter table public.sale_units add constraint sale_units_kind_check check (kind in ('business', 'division', 'asset'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sale-docs', 'sale-docs', false, 26214400, array['application/pdf','image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "sale-docs: managers read" on storage.objects;
create policy "sale-docs: managers read" on storage.objects for select to authenticated
  using (bucket_id = 'sale-docs' and public.is_org_manager(public.try_uuid((storage.foldername(name))[1])));
drop policy if exists "sale-docs: managers upload" on storage.objects;
create policy "sale-docs: managers upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'sale-docs' and public.is_org_manager(public.try_uuid((storage.foldername(name))[1])));
drop policy if exists "sale-docs: managers delete" on storage.objects;
create policy "sale-docs: managers delete" on storage.objects for delete to authenticated
  using (bucket_id = 'sale-docs' and public.is_org_manager(public.try_uuid((storage.foldername(name))[1])));
