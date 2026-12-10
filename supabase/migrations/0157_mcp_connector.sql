-- EventureOS MCP connector (Claude custom connector at /api/mcp).
-- Lists the business tables (those with an organisation_id) and their columns, so the connector's
-- browse_records tool can offer them. Runs as the caller (security invoker): information_schema only shows
-- tables the signed-in role can access, and Row Level Security still decides which rows they read.
create or replace function public.mcp_describe_tables()
returns table(table_name text, columns jsonb)
language sql
stable
security invoker
set search_path = public
as $$
  select c.table_name::text,
         jsonb_agg(jsonb_build_object('name', c.column_name, 'type', c.data_type) order by c.ordinal_position)
  from information_schema.columns c
  where c.table_schema = 'public'
    and exists (select 1 from information_schema.columns o
                where o.table_schema = 'public' and o.table_name = c.table_name and o.column_name = 'organisation_id')
    and exists (select 1 from information_schema.tables t
                where t.table_schema = 'public' and t.table_name = c.table_name and t.table_type = 'BASE TABLE')
  group by c.table_name
  order by c.table_name
$$;

revoke all on function public.mcp_describe_tables() from public, anon;
grant execute on function public.mcp_describe_tables() to authenticated;
