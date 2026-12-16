begin;

create table public.editorial_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('editor', 'publisher'))
);
alter table public.editorial_members enable row level security;
revoke all on public.editorial_members from public, anon, authenticated;
grant select on public.editorial_members to authenticated;
create policy editorial_own_membership on public.editorial_members for select to authenticated
  using (user_id = (select auth.uid()) or (select public.editorial_is_admin()));

create function public.editorial_role()
returns text language sql stable security invoker set search_path = ''
as $$
  select case when public.editorial_is_admin() then 'admin'
    else (select role from public.editorial_members where user_id = (select auth.uid())) end
$$;
revoke all on function public.editorial_role() from public, anon, authenticated;
grant execute on function public.editorial_role() to authenticated;

create function public.editorial_assign(p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.editorial_is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_role is null then
    delete from public.editorial_members where user_id = p_user;
  else
    insert into public.editorial_members values (p_user, p_role)
    on conflict (user_id) do update set role = excluded.role;
  end if;
end $$;
revoke all on function public.editorial_assign(uuid, text) from public, anon, authenticated;
grant execute on function public.editorial_assign(uuid, text) to authenticated;

create policy editorial_member_articles on public.editorial_articles for all to authenticated
  using ((select public.editorial_role()) in ('editor', 'publisher'))
  with check ((select public.editorial_role()) in ('editor', 'publisher'));
create policy editorial_member_authors on public.editorial_authors for select to authenticated
  using ((select public.editorial_role()) in ('editor', 'publisher'));

alter table public.editorial_release_requests
  add column automation_state text check (automation_state in ('queued', 'running', 'deployed', 'failed')),
  add column deployed_sha text check (deployed_sha ~ '^[0-9a-f]{40}$'),
  add column verified_at timestamptz,
  add column worker_run_id text;

create unique index editorial_one_active_release on public.editorial_release_requests ((true))
  where automation_state in ('queued', 'running');
create policy editorial_member_requests on public.editorial_release_requests for select to authenticated
  using ((select public.editorial_role()) in ('editor', 'publisher'));
-- Keep the existing manual flow available during rollout. Admin browser
-- clients cannot change the outcome or payload of an automated release.
drop policy editorial_admin_requests on public.editorial_release_requests;
create policy editorial_admin_read_requests on public.editorial_release_requests for select to authenticated
  using ((select public.editorial_is_admin()));
create policy editorial_admin_manual_insert on public.editorial_release_requests for insert to authenticated
  with check (automation_state is null and (select public.editorial_is_admin()));
create policy editorial_admin_manual_update on public.editorial_release_requests for update to authenticated
  using (automation_state is null and (select public.editorial_is_admin()))
  with check (automation_state is null and (select public.editorial_is_admin()));
grant select, update on public.editorial_release_requests to service_role;

create or replace function public.editorial_freeze_request()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare
  draft public.editorial_articles%rowtype;
  author_docs jsonb;
  requester text := public.editorial_role();
begin
  if requester is null or requester not in ('admin', 'publisher')
      or (new.operation = 'unpublish' and requester <> 'admin') then
    raise exception 'Publishing permission required' using errcode = '42501';
  end if;
  select * into draft from public.editorial_articles where article_id = new.article_id for share;
  if not found or draft.revision <> new.expected_revision then
    raise exception 'Reload the article and review the latest revision';
  end if;
  if new.operation = 'publish' then
    if draft.status <> 'review' then raise exception 'Save the article for review first'; end if;
    select jsonb_object_agg(author_id, document || jsonb_build_object('slug', author_id))
      into author_docs from public.editorial_authors
      where author_id in (draft.document->>'authorId', draft.document->>'reviewedByAuthorId');
    if author_docs is null or not (author_docs ? coalesce(draft.document->>'authorId', '')) then
      raise exception 'Select a saved author before publishing';
    end if;
  end if;
  new.payload := jsonb_build_object(
    'article', draft.document || jsonb_build_object('articleId', draft.article_id),
    'authors', coalesce(author_docs, '{}'::jsonb)
  );
  return new;
end $$;

create function public.editorial_enqueue(p_article text, p_operation text, p_revision bigint, p_base text)
returns table(id uuid, automation_state text) language plpgsql security definer set search_path = ''
as $$
declare
  requester text := public.editorial_role();
  existing public.editorial_release_requests%rowtype;
begin
  if requester is null or requester not in ('admin', 'publisher')
      or (p_operation = 'unpublish' and requester <> 'admin') then
    raise exception 'Publishing permission required' using errcode = '42501';
  end if;
  if p_article is null or p_article !~ '^a[0-9]{4,15}$' or p_operation is null
    or p_operation not in ('publish', 'unpublish') or p_revision is null or p_revision < 1
    or p_base is null or p_base !~ '^(repository-v3|[a-f0-9-]{36})$' then
    raise exception 'Invalid release details';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(206129001);
  select * into existing from public.editorial_release_requests r
    where r.automation_state is not null and r.article_id = p_article and r.operation = p_operation
      and r.expected_revision = p_revision and r.base_release = p_base
    order by r.created_at desc limit 1;
  if existing.automation_state in ('queued', 'running', 'deployed') then
    return query select existing.id, existing.automation_state;
    return;
  end if;
  if exists (select 1 from public.editorial_release_requests r where r.automation_state in ('queued', 'running')) then
    raise exception 'Another release is running. Wait for it to finish and reload this page.';
  end if;
  if existing.automation_state = 'failed' then
    if not exists (select 1 from public.editorial_articles a where a.article_id = p_article and a.revision = p_revision) then
      raise exception 'Reload the article and review the latest revision';
    end if;
    return query update public.editorial_release_requests r set automation_state = 'queued', feedback = null, worker_run_id = null
      where r.id = existing.id returning r.id, r.automation_state;
    return;
  end if;
  return query insert into public.editorial_release_requests as r
    (article_id, operation, base_release, expected_revision, automation_state)
    values (p_article, p_operation, p_base, p_revision, 'queued') returning r.id, r.automation_state;
end $$;
revoke all on function public.editorial_enqueue(text, text, bigint, text) from public, anon, authenticated;
grant execute on function public.editorial_enqueue(text, text, bigint, text) to authenticated;

create function public.editorial_claim(p_id uuid, p_run text)
returns setof public.editorial_release_requests language plpgsql security definer set search_path = ''
as $$
begin
  update public.editorial_release_requests r set automation_state = 'failed',
    feedback = 'The requester no longer has publishing permission.'
    where id = p_id and automation_state = 'queued'
    and not exists (select 1 from public.admin_profiles a where a.id = r.created_by and a.role = 'admin')
    and (r.operation = 'unpublish' or not exists (
      select 1 from public.editorial_members m where m.user_id = r.created_by and m.role = 'publisher'));
  -- Mark stale requests without returning their frozen content to the worker.
  update public.editorial_release_requests r set automation_state = 'failed',
    feedback = 'The reviewed revision changed. Review the latest draft before publishing.'
    where id = p_id and automation_state = 'queued'
    and not exists (select 1 from public.editorial_articles a where a.article_id = r.article_id and a.revision = r.expected_revision);
  return query update public.editorial_release_requests r set automation_state = 'running', worker_run_id = p_run
    where id = p_id and (automation_state = 'queued' or (automation_state = 'running' and worker_run_id = p_run))
      and outcome = 'pending' returning r.*;
end $$;
revoke all on function public.editorial_claim(uuid, text) from public, anon, authenticated;
grant execute on function public.editorial_claim(uuid, text) to service_role;
commit;
