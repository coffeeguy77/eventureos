-- Guard: an update to organisations.settings can never silently drop top-level sections.
-- On 11 Dec 2026 a background job read the settings, the read failed, and it wrote back {"roastery": …} only —
-- erasing every other section. From now on any section missing from the new value is kept from the old one.
-- To really remove a section, set `select set_config('eos.settings_replace', 'on', true);` in the same transaction.
create or replace function public.organisations_keep_settings() returns trigger language plpgsql as $$
declare k text;
begin
  if coalesce(current_setting('eos.settings_replace', true), '') = 'on' then return new; end if;
  if old.settings is null or jsonb_typeof(old.settings) <> 'object' then return new; end if;
  if new.settings is null or jsonb_typeof(new.settings) <> 'object' then new.settings := old.settings; return new; end if;
  for k in select jsonb_object_keys(old.settings) loop
    if not (new.settings ? k) then new.settings := jsonb_set(new.settings, array[k], old.settings -> k, true); end if;
  end loop;
  return new;
end $$;
drop trigger if exists organisations_keep_settings on public.organisations;
create trigger organisations_keep_settings before update of settings on public.organisations
  for each row execute function public.organisations_keep_settings();
