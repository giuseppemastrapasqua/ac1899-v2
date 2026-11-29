create or replace function public.ac1899_limit_news_20261129()
returns trigger language plpgsql security definer set search_path='' as $$
declare
  day_start constant timestamptz := '2026-11-29 00:00 Europe/Rome';
  day_end constant timestamptz := '2026-11-30 00:00 Europe/Rome';
  new_stamp timestamptz;
  old_stamp timestamptz;
  used_count bigint;
begin
  if tg_table_name = 'news' then
    new_stamp := new.created_at;
    if tg_op = 'UPDATE' then old_stamp := old.created_at; end if;
  else
    new_stamp := new.published_at;
    if tg_op = 'UPDATE' then old_stamp := old.published_at; end if;
  end if;
  if new_stamp is null or new_stamp < day_start or new_stamp >= day_end
    or (old_stamp >= day_start and old_stamp < day_end) then
    return new;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(1899, 20261129);
  select
    (select count(*) from public.ac1899_news_archive where published_at >= day_start and published_at < day_end) +
    (select count(*) from public.news where created_at >= day_start and created_at < day_end)
  into used_count;
  if used_count >= 20 then return null; end if;
  return new;
end $$;
revoke all on function public.ac1899_limit_news_20261129() from public, anon, authenticated;
create trigger ac1899_limit_news_20261129 before insert or update of published_at on public.ac1899_news_archive
  for each row execute function public.ac1899_limit_news_20261129();
create trigger ac1899_limit_news_20261129 before insert or update of created_at on public.news
  for each row execute function public.ac1899_limit_news_20261129();
