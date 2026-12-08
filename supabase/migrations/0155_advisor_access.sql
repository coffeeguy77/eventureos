-- Advisor logins (e.g. a business broker) are locked down in the database itself.
-- The role is not in is_org_member / is_org_staff / is_org_team / is_org_manager, so every existing policy
-- already shuts them out. This opens ONLY the apps an owner ticks for them — Business Sales for now.

-- 1. Business Sales: managers as before, plus an advisor who has '/business-sale' ticked.
create or replace function public.can_use_sales(org uuid)
returns boolean language sql stable security definer set search_path to '' as $$
  select public.is_org_manager(org) or exists (
    select 1 from public.organisation_users ou join public.organisations o on o.id = ou.organisation_id
     where ou.organisation_id = org and ou.user_id = auth.uid() and ou.status = 'active'
       and ou.role = 'advisor' and '/business-sale' = any (coalesce(ou.access, '{}'::text[]))
       and (ou.expires_at is null or ou.expires_at > now()) and o.status = 'active');
$$;
revoke all on function public.can_use_sales(uuid) from public, anon;
grant execute on function public.can_use_sales(uuid) to authenticated;

-- Every Business Sales table policy: is_org_manager(organisation_id) → can_use_sales(organisation_id)
do $$
declare p record; q text; c text;
begin
  for p in select tablename, policyname, qual, with_check from pg_policies
            where schemaname = 'public' and tablename like 'sale\_%' loop
    q := replace(p.qual, 'is_org_manager(organisation_id)', 'can_use_sales(organisation_id)');
    c := replace(p.with_check, 'is_org_manager(organisation_id)', 'can_use_sales(organisation_id)');
    if q is distinct from p.qual or c is distinct from p.with_check then
      execute format('alter policy %I on public.%I', p.policyname, p.tablename)
        || case when q is not null then format(' using (%s)', q) else '' end
        || case when c is not null then format(' with check (%s)', c) else '' end;
    end if;
  end loop;
  -- Listing photos and private documents
  for p in select policyname, qual, with_check from pg_policies
            where schemaname = 'storage' and tablename = 'objects'
              and (coalesce(qual, '') ~ 'sale-(docs|media)' or coalesce(with_check, '') ~ 'sale-(docs|media)') loop
    q := replace(p.qual, 'is_org_manager(', 'can_use_sales(');
    c := replace(p.with_check, 'is_org_manager(', 'can_use_sales(');
    if q is distinct from p.qual or c is distinct from p.with_check then
      execute format('alter policy %I on storage.objects', p.policyname)
        || case when q is not null then format(' using (%s)', q) else '' end
        || case when c is not null then format(' with check (%s)', c) else '' end;
    end if;
  end loop;
end $$;

-- 2. The app shell needs the business's name/branding and which apps it has — but not its settings
--    (bank details, share tokens, integrations). Advisors get this safe subset only.
create or replace function public.advisor_organisation(p_org uuid)
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object(
    'id', o.id, 'name', o.name, 'slug', o.slug, 'business_type', o.business_type, 'contact_email', o.contact_email,
    'brand_colour', o.brand_colour, 'logo_url', o.logo_url, 'timezone', o.timezone, 'currency', o.currency, 'plan', o.plan,
    'settings', jsonb_strip_nulls(jsonb_build_object('app_icon', o.settings -> 'app_icon')),
    'app_access', o.app_access)
    from public.organisations o join public.organisation_users ou on ou.organisation_id = o.id
   where o.id = p_org and o.status = 'active' and ou.user_id = auth.uid() and ou.role = 'advisor' and ou.status = 'active'
     and (ou.expires_at is null or ou.expires_at > now());
$$;
revoke all on function public.advisor_organisation(uuid) from public, anon;
grant execute on function public.advisor_organisation(uuid) to authenticated;

-- 3. Advisors don't see the rest of the team's names and emails (team members still see the advisor).
alter policy users_select on public.users using (
  (id = auth.uid()) or public.is_super_admin() or exists (
    select 1 from public.organisation_users mine join public.organisation_users theirs on theirs.organisation_id = mine.organisation_id
     where mine.user_id = auth.uid() and mine.status = 'active' and mine.role <> 'advisor' and theirs.user_id = users.id));

-- 4. Never auto-add an advisor to events.
create or replace function public.event_add_default_staff_guard() returns trigger language plpgsql as $$
begin
  if new.role = 'advisor' then new.auto_add_to_events := false; new.sees_job_details := false; end if;
  return new;
end $$;
drop trigger if exists organisation_users_advisor_guard on public.organisation_users;
create trigger organisation_users_advisor_guard before insert or update on public.organisation_users
  for each row execute function public.event_add_default_staff_guard();
