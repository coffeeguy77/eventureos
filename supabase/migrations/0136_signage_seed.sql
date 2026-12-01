-- 0136 — Signage: set up a business's catalogue from lib/signage/data/catalogue.json, and its first price book.
-- Used by Printing → Catalogue → "Set up the catalogue" (as the signed-in manager, so RLS applies), and run once
-- for Web Culture and Bean Culture. Idempotent: rows already there are left exactly as they are.

create or replace function public.sg_seed_catalogue(p_org uuid, p_cat jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare c jsonb; s jsonb; p jsonb; o jsonb; ci int := 0; si int; pi int; oi int; cid uuid; sid uuid; pid uuid; n int := 0; opts jsonb;
begin
  if not public.is_org_manager(p_org) and current_user not in ('postgres', 'service_role') then raise exception 'Only managers can set up the catalogue'; end if;
  for c in select * from jsonb_array_elements(p_cat -> 'categories') loop
    insert into public.sg_categories (organisation_id, slug, name, blurb, description, icon, seo_title, seo_description, position)
    values (p_org, c->>'slug', c->>'name', c->>'blurb', c->>'description', coalesce(c->>'icon', 'box'), c->>'seo_title', c->>'seo_description', ci * 10)
    on conflict (organisation_id, slug) do nothing;
    select id into cid from public.sg_categories where organisation_id = p_org and slug = c->>'slug';
    si := 0;
    for s in select * from jsonb_array_elements(c -> 'subcategories') loop
      insert into public.sg_subcategories (organisation_id, category_id, slug, name, blurb, icon, position)
      values (p_org, cid, s->>'slug', s->>'name', coalesce(s->>'blurb', s->'products'->0->>'blurb'), coalesce(s->>'icon', s->'products'->0->>'icon', c->>'icon', 'box'), si * 10)
      on conflict (category_id, slug) do nothing;
      select id into sid from public.sg_subcategories where category_id = cid and slug = s->>'slug';
      pi := 0;
      for p in select * from jsonb_array_elements(s -> 'products') loop
        insert into public.sg_products (organisation_id, category_id, subcategory_id, slug, name, blurb, icon, engine, quote_mode, config, keywords,
                                        seo_title, seo_description, legacy, turnaround, position)
        values (p_org, cid, sid, p->>'slug', p->>'name', p->>'blurb', coalesce(p->>'icon', c->>'icon', 'box'), p->>'engine', p->>'quote_mode',
                coalesce(p->'config', '{}'), p->>'keywords', (p->>'name') || ' Canberra', concat_ws(' ', p->>'blurb', 'Made in Canberra — get a live quote online.'),
                coalesce(p->'legacy', '[]'), p->>'turnaround', si * 100 + pi)
        on conflict (organisation_id, slug) do nothing;
        get diagnostics n = row_count;
        select id into pid from public.sg_products where organisation_id = p_org and slug = p->>'slug';
        opts := case jsonb_typeof(p->'options') when 'string' then p_cat->'optionSets'->(p->>'options') when 'array' then p->'options' else '[]'::jsonb end;
        oi := 0;
        for o in select * from jsonb_array_elements(coalesce(opts, '[]')) loop
          insert into public.sg_options (organisation_id, product_id, kind, slug, name, price_key, per, is_default, position)
          values (p_org, pid, o->>'kind', o->>'slug', o->>'name', o->>'price_key', coalesce(o->>'per', 'job'), coalesce((o->>'is_default')::boolean, false), oi * 10)
          on conflict (product_id, kind, slug) do nothing;
          oi := oi + 1;
        end loop;
        pi := pi + 1;
      end loop;
      si := si + 1;
    end loop;
    ci := ci + 1;
  end loop;
  return (select count(*) from public.sg_products where organisation_id = p_org);
end $$;
revoke all on function public.sg_seed_catalogue(uuid, jsonb) from public, anon;
grant execute on function public.sg_seed_catalogue(uuid, jsonb) to authenticated;

-- Price book 1 (published): every row of the existing price list (checked flags carried over — unchecked rows are
-- never quoted), the per-metre print and cut rates (checked only where the business already set them in Printing
-- settings), and empty, unchecked rows for laminates, tape, 3D machine time and filament — to fill in and check.
-- Two 3D printers: Prusa MK4 (PrusaSlicer) and the four-colour Bambu Lab X1 Carbon (OrcaSlicer), not validated yet.
create or replace function public.sg_seed_prices(p_org uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare v uuid; pr jsonb; live boolean;
begin
  if not public.is_org_manager(p_org) and current_user not in ('postgres', 'service_role') then raise exception 'Only managers can set up prices'; end if;
  select id into v from public.sg_price_versions where organisation_id = p_org order by number limit 1;
  if v is not null then return v; end if;
  insert into public.sg_price_versions (organisation_id, number, status, source, note, published_at)
  values (p_org, 1, 'published', 'import', 'Starting prices: the sign price list as it stood, plus the per-metre print and cut rates', now()) returning id into v;
  insert into public.sg_prices (organisation_id, version_id, key, label, grp, variant, unit, supplier_cost_cents, retail_cents, minimum_cents, reviewed, meta)
  select p_org, v, i.ref, i.product || coalesce(' — ' || i.variant, ''), i.category || ' · ' || i.product, i.variant, i.unit, i.cost_cents, i.price_cents,
         i.minimum_cents, i.reviewed, jsonb_build_object('category', i.category, 'product', i.product, 'flag', i.flag)
  from public.print_price_items i where i.organisation_id = p_org;
  select settings -> 'printing' into pr from public.organisations where id = p_org;
  live := pr is not null and jsonb_typeof(pr) = 'object';
  insert into public.sg_prices (organisation_id, version_id, key, label, grp, unit, retail_cents, reviewed, meta) values
    (p_org, v, 'roll:print_lm', 'Printing per lineal metre', 'Roll printing', 'lm', round(coalesce((pr->>'printMetre')::numeric, 120) * 100), live, '{}'),
    (p_org, v, 'roll:setup', 'Setup per job', 'Roll printing', 'job', round(coalesce((pr->>'setup')::numeric, 40) * 100), live, '{}'),
    (p_org, v, 'roll:cut_first', 'Cutting — first metre', 'Roll printing', 'job', round(coalesce((pr->>'cutFirst')::numeric, 50) * 100), live, '{}'),
    (p_org, v, 'roll:cut_lm', 'Cutting — each metre after', 'Roll printing', 'lm', round(coalesce((pr->>'cutMetre')::numeric, 20) * 100), live, '{}'),
    (p_org, v, 'roll:width', 'Roll width', 'Roll printing', 'm', null, live, jsonb_build_object('width_m', coalesce((pr->>'rollWidth')::numeric, 1.2))),
    (p_org, v, 'roll:laminate_lm', 'Laminate per lineal metre', 'Roll printing', 'lm', null, false, '{}'),
    (p_org, v, 'roll:antislip_lm', 'Anti-slip floor laminate per lineal metre', 'Roll printing', 'lm', null, false, '{}'),
    (p_org, v, 'roll:tape_lm', 'Application tape per lineal metre', 'Roll printing', 'lm', null, false, '{}'),
    (p_org, v, 'm3d:prusa-mk4:hour', 'Prusa MK4 — machine time per hour', '3D printing', 'hour', null, false, '{}'),
    (p_org, v, 'm3d:prusa-mk4:setup', 'Prusa MK4 — setup per job', '3D printing', 'job', null, false, '{}'),
    (p_org, v, 'm3d:bambu-x1c:hour', 'Bambu Lab X1 Carbon — machine time per hour', '3D printing', 'hour', null, false, '{}'),
    (p_org, v, 'm3d:bambu-x1c:setup', 'Bambu Lab X1 Carbon — setup per job', '3D printing', 'job', null, false, '{}'),
    (p_org, v, 'm3d:finish:part', 'Finishing per part (support removal, clean-up)', '3D printing', 'each', null, false, '{}'),
    (p_org, v, 'fil:pla:kg', 'PLA filament per kg', '3D printing', 'kg', null, false, '{}'),
    (p_org, v, 'fil:petg:kg', 'PETG filament per kg', '3D printing', 'kg', null, false, '{}'),
    (p_org, v, 'fil:asa:kg', 'ASA filament per kg', '3D printing', 'kg', null, false, '{}'),
    (p_org, v, 'fil:abs:kg', 'ABS filament per kg', '3D printing', 'kg', null, false, '{}'),
    (p_org, v, 'fil:tpu:kg', 'TPU filament per kg', '3D printing', 'kg', null, false, '{}')
  on conflict (version_id, key) do nothing;
  insert into public.sg_machines (organisation_id, slug, name, slicer, printer_profile, colours, bed_x_mm, bed_y_mm, bed_z_mm, materials, qualities, position) values
    (p_org, 'prusa-mk4', 'Prusa MK4', 'prusaslicer', 'Original Prusa MK4 0.4 nozzle', 1, 250, 210, 220,
     '[{"slug":"pla","name":"PLA","visible":true},{"slug":"petg","name":"PETG","visible":true},{"slug":"asa","name":"ASA","visible":true},{"slug":"tpu","name":"TPU","visible":true}]',
     '[{"slug":"draft","name":"Draft — 0.30 mm","layer_mm":0.3},{"slug":"standard","name":"Standard — 0.20 mm","layer_mm":0.2},{"slug":"fine","name":"Fine — 0.10 mm","layer_mm":0.1}]', 0),
    (p_org, 'bambu-x1c', 'Bambu Lab X1 Carbon (4 colours)', 'orcaslicer', 'Bambu Lab X1 Carbon 0.4 nozzle', 4, 256, 256, 256,
     '[{"slug":"pla","name":"PLA","visible":true},{"slug":"petg","name":"PETG","visible":true},{"slug":"abs","name":"ABS","visible":true},{"slug":"asa","name":"ASA","visible":true}]',
     '[{"slug":"draft","name":"Draft — 0.28 mm","layer_mm":0.28},{"slug":"standard","name":"Standard — 0.20 mm","layer_mm":0.2},{"slug":"fine","name":"Fine — 0.12 mm","layer_mm":0.12}]', 1)
  on conflict (organisation_id, slug) do nothing;
  return v;
end $$;
revoke all on function public.sg_seed_prices(uuid) from public, anon;
grant execute on function public.sg_seed_prices(uuid) to authenticated;

-- Run once for the two businesses that sell printing: see the seed call in the deploy notes (the catalogue JSON is
-- passed in from lib/signage/data/catalogue.json).
