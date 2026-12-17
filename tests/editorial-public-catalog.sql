-- Isolated database only, after editorial migrations and seed.
begin;
insert into public.editorial_articles(document, status)
select document, 'review' from public.editorial_articles where article_id = 'a0001';

do $$
begin
  if has_table_privilege('anon', 'public.editorial_public_catalog', 'select')
     or has_table_privilege('authenticated', 'public.editorial_public_catalog', 'select')
     or has_function_privilege('authenticated',
          'public.editorial_publish_catalog(uuid,text,bigint,bigint,jsonb,text)', 'execute') then
    raise exception 'The catalog or write RPC is directly accessible to a browser role';
  end if;
end $$;

set local role service_role;
do $$
declare
  admin uuid := '11111111-1111-4111-8111-111111111111';
  scheduler uuid := '22222222-2222-4222-8222-222222222222';
begin
  begin
    perform public.editorial_publish_catalog(scheduler, 'a0001', 1, 0, '{}', 'publish');
    raise exception 'Scheduler could publish';
  exception when insufficient_privilege then null; end;
  begin
    perform public.editorial_publish_catalog(admin, 'a0009', 1, 0, '{}', 'publish');
    raise exception 'Test article could publish' using errcode = 'XX000';
  exception when raise_exception then null; end;
  begin
    perform public.editorial_publish_catalog(admin, 'a0001', 1, 0, '{}', 'publish');
    raise exception 'Draft could publish' using errcode = 'XX000';
  exception when raise_exception then null; end;
end $$;
reset role;
insert into auth.users (id) values ('44444444-4444-4444-8444-444444444444');
insert into public.editorial_members (user_id, role) values ('44444444-4444-4444-8444-444444444444', 'publisher');
update public.editorial_articles set status = 'review' where article_id = 'a0001';
set local role service_role;
do $$
declare
  admin uuid := '11111111-1111-4111-8111-111111111111';
begin
  if not public.editorial_publish_catalog('44444444-4444-4444-8444-444444444444', 'a0001', 2, 0, '{"articles":[]}', 'publish')
     or public.editorial_publish_catalog(admin, 'a0001', 2, 0, '{"stale":true}', 'publish') then
    raise exception 'Catalog compare-and-swap failed';
  end if;
  if (select catalog from public.editorial_public_catalog where singleton) <> '{"articles":[]}'::jsonb then
    raise exception 'The stale publish overwrote the live catalog';
  end if;
  begin
    perform public.editorial_publish_catalog('44444444-4444-4444-8444-444444444444', 'a0001', null, 1, '{}', 'unpublish');
    raise exception 'Publisher could unpublish';
  exception when insufficient_privilege then null; end;
  if not public.editorial_publish_catalog(admin, 'a0001', null, 1, '{}', 'unpublish') then
    raise exception 'Administrator could not unpublish';
  end if;
end $$;
rollback;
