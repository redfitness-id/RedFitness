-- Run on an isolated database after the CMS, direct publishing and cancellation migrations and seed.
begin;
insert into auth.users (id) values ('33333333-3333-4333-8333-333333333333'), ('44444444-4444-4444-8444-444444444444');
insert into public.editorial_articles (document, status)
select document, 'review' from public.editorial_articles where article_id = 'a0001';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111"}', true);
select public.editorial_assign('33333333-3333-4333-8333-333333333333', 'editor');
select public.editorial_assign('44444444-4444-4444-8444-444444444444', 'publisher');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333"}', true);
do $$
begin
  if public.editorial_role() <> 'editor' then raise exception 'Expected editor'; end if;
  update public.editorial_articles set status = 'review' where article_id = 'a0001';
  if not found then raise exception 'Editor could not edit'; end if;
  begin
    perform public.editorial_enqueue('a0001', 'publish', 2, 'repository-v3');
    raise exception 'Editor bypassed publishing permission';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-8444-444444444444"}', true);
do $$
declare
  first_id uuid;
  duplicate_id uuid;
begin
  select id into first_id from public.editorial_enqueue('a0001', 'publish', 2, 'repository-v3');
  select id into duplicate_id from public.editorial_enqueue('a0001', 'publish', 2, 'repository-v3');
  if first_id is null or first_id <> duplicate_id then raise exception 'Duplicate release created'; end if;
  if not exists (select 1 from public.editorial_release_requests
    where id = first_id and payload->'article'->>'articleId' = 'a0001' and payload->'authors' ? 'red-fitness')
    then raise exception 'Reviewed content or author was not frozen'; end if;
  update public.editorial_release_requests set outcome = 'withdrawn' where id = first_id;
  if found then raise exception 'Browser changed automated release outcome'; end if;
  begin
    perform public.editorial_enqueue('a0009', 'publish', 1, 'repository-v3');
    raise exception 'Second release was accepted' using errcode = 'XX000';
  exception when raise_exception then null; end;
  begin
    perform public.editorial_enqueue('a0001', 'unpublish', 2, 'repository-v3');
    raise exception 'Publisher bypassed unpublish permission';
  exception when insufficient_privilege then null; end;
  perform set_config('test.release_id', first_id::text, true);
end $$;
set local role service_role;
do $$
declare
  key uuid := current_setting('test.release_id')::uuid;
begin
  if (select count(*) from public.editorial_claim(key, '1001')) <> 1 then raise exception 'Worker could not claim'; end if;
  if (select count(*) from public.editorial_claim(key, '1002')) <> 0 then raise exception 'Duplicate worker claimed'; end if;
  if (select count(*) from public.editorial_claim(key, '1001')) <> 1 then raise exception 'Worker could not recover'; end if;
  update public.editorial_release_requests set automation_state = 'failed', feedback = 'Fixture deployment failure' where id = key;
end $$;
set local role authenticated;
do $$
declare
  key uuid := current_setting('test.release_id')::uuid;
  retried uuid;
begin
  select id into retried from public.editorial_enqueue('a0001','publish',2,'repository-v3');
  if retried <> key then raise exception 'Retry did not preserve frozen request'; end if;
  update public.editorial_articles set status = 'draft' where article_id = 'a0001';
end $$;
set local role service_role;
do $$
begin
  if (select count(*) from public.editorial_claim(current_setting('test.release_id')::uuid, '1003')) <> 0
    then raise exception 'Stale revision was claimed'; end if;
  if not exists (select 1 from public.editorial_release_requests
    where id = current_setting('test.release_id')::uuid and automation_state = 'failed')
    then raise exception 'Stale failure was not persisted'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111"}', true);
select set_config('test.queued_id', id::text, true)
  from public.editorial_enqueue('a0001','unpublish',3,'repository-v3');
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-8444-444444444444"}', true);
do $$
begin
  begin
    perform public.editorial_cancel_queued(current_setting('test.queued_id')::uuid);
    raise exception 'Publisher bypassed cancellation permission';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111"}', true);
do $$
declare
  queued_id uuid := current_setting('test.queued_id')::uuid;
begin
  if not public.editorial_cancel_queued(queued_id) then raise exception 'Queued request was not cancelled'; end if;
  if public.editorial_cancel_queued(queued_id) then raise exception 'Repeated cancellation changed a closed request'; end if;
  if not exists (select 1 from public.editorial_release_requests
    where id = queued_id and outcome = 'withdrawn' and automation_state is null and worker_run_id is null)
    then raise exception 'Withdrawal was not recorded on the original request'; end if;
  if exists (select 1 from public.editorial_release_requests where automation_state in ('queued', 'running'))
    then raise exception 'Active release lock was not cleared'; end if;
end $$;
select set_config('test.next_id', id::text, true)
  from public.editorial_enqueue('a0009','publish',1,'repository-v3');
set local role service_role;
do $$
begin
  if (select count(*) from public.editorial_claim(current_setting('test.queued_id')::uuid, '1004')) <> 0
    then raise exception 'Worker claimed withdrawn request'; end if;
  if (select count(*) from public.editorial_claim(current_setting('test.next_id')::uuid, '1005')) <> 1
    then raise exception 'Next release could not claim the queue'; end if;
end $$;
set local role authenticated;
do $$
begin
  if public.editorial_cancel_queued(current_setting('test.next_id')::uuid)
    then raise exception 'Cancellation succeeded after a worker claimed the request'; end if;
end $$;
rollback;
