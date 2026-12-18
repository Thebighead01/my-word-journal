-- The 30-day "Recently deleted" bin: entries deleted more than 30 days ago are
-- removed for good, with their versions, tags and attachments (cascade).
create or replace function public.purge_expired_bin()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  delete from public.entries
  where deleted_at is not null and deleted_at < now() - interval '30 days';
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.purge_expired_bin() from public, anon, authenticated;

-- Supabase has pg_cron; plain Postgres (CI) may not, so schedule only if present.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('purge-expired-bin', '15 3 * * *', 'select public.purge_expired_bin()');
  end if;
end $$;
