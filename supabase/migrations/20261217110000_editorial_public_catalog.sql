begin;

-- This table contains only revisions explicitly approved for public display.
create table public.editorial_public_catalog (
  singleton boolean primary key default true check (singleton),
  version bigint not null,
  catalog jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.editorial_public_catalog enable row level security;
revoke all on public.editorial_public_catalog from public, anon, authenticated;
grant select on public.editorial_public_catalog to service_role;

create function public.editorial_publish_catalog(
  p_actor uuid, p_article text, p_revision bigint, p_version bigint, p_catalog jsonb, p_operation text
)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if p_operation is null or p_operation not in ('publish', 'unpublish') then
    raise exception 'Invalid publication operation';
  end if;
  if not exists (select 1 from public.admin_profiles where id = p_actor and role = 'admin')
     and (p_operation = 'unpublish' or not exists (select 1 from public.editorial_members where user_id = p_actor and role = 'publisher')) then
    raise exception 'Publishing permission required' using errcode = '42501';
  end if;
  if p_article in ('a0009', 'a0010') then
    raise exception 'Test articles cannot be published';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(206129001);
  if exists (select 1 from public.editorial_release_requests where automation_state = 'running') then
    raise exception 'An existing editorial release is running';
  end if;
  if p_operation = 'publish' then
    perform 1 from public.editorial_articles where article_id = p_article
      and revision = p_revision and status = 'review' for share;
    if not found then
      raise exception 'The reviewed revision changed. Reload and review the draft again';
    end if;
  end if;
  if coalesce((select version from public.editorial_public_catalog where singleton), 0) <> p_version then
    return false;
  end if;
  insert into public.editorial_public_catalog (singleton, version, catalog)
    values (true, p_version + 1, p_catalog)
    on conflict (singleton) do update
      set version = excluded.version, catalog = excluded.catalog, updated_at = now();
  return true;
end $$;

revoke all on function public.editorial_publish_catalog(uuid,text,bigint,bigint,jsonb,text) from public, anon, authenticated;
grant execute on function public.editorial_publish_catalog(uuid,text,bigint,bigint,jsonb,text) to service_role;

commit;
