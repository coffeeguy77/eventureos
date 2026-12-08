-- Outside advisor (e.g. a business broker): a login that only reaches the apps the owner ticks.
-- Added on its own because a new enum value can't be used in the same transaction that adds it.
alter type public.org_role add value if not exists 'advisor';
