-- Allow inviting an outside advisor (e.g. a business broker). The invitations table had its own list of roles.
alter table public.organisation_invitations drop constraint if exists organisation_invitations_role_check;
alter table public.organisation_invitations add constraint organisation_invitations_role_check
  check (role = any (array['owner'::public.org_role, 'admin'::public.org_role, 'manager'::public.org_role,
                           'sales'::public.org_role, 'staff'::public.org_role, 'advisor'::public.org_role]));
