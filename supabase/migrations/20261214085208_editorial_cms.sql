begin;

create sequence public.editorial_article_number start with 9;
revoke all on sequence public.editorial_article_number from public, anon, authenticated;
grant usage on sequence public.editorial_article_number to authenticated;

create function public.editorial_article_id(number bigint)
returns text language sql immutable strict set search_path = ''
as $$ select 'a' || lpad(number::text, greatest(4, length(number::text)), '0') $$;

create table public.editorial_authors (
  author_id text primary key check (author_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  document jsonb not null check (jsonb_typeof(document) = 'object' and octet_length(document::text) <= 24000),
  revision bigint not null default 1
);

create table public.editorial_articles (
  number bigint primary key default nextval('public.editorial_article_number'),
  article_id text generated always as (public.editorial_article_id(number)) stored unique,
  document jsonb not null check (jsonb_typeof(document) = 'object' and octet_length(document::text) <= 160000),
  status text not null default 'draft' check (status in ('draft', 'review')),
  revision bigint not null default 1
);
alter sequence public.editorial_article_number owned by public.editorial_articles.number;

create table public.editorial_release_requests (
  id uuid primary key default gen_random_uuid(),
  article_id text not null references public.editorial_articles(article_id),
  operation text not null check (operation in ('publish', 'unpublish')),
  base_release text not null check (base_release ~ '^(repository-v3|[a-f0-9-]{36})$'),
  expected_revision bigint not null,
  payload jsonb not null,
  outcome text not null default 'pending' check (outcome in ('pending', 'failed', 'withdrawn')),
  feedback text check (length(feedback) <= 2000),
  created_at timestamptz not null default now(),
  created_by uuid not null default auth.uid(),
  check (outcome <> 'failed' or nullif(btrim(feedback), '') is not null)
);

-- Existing admin_profiles is the server-side authority. User metadata and client
-- state have no bearing on this check.
create function public.editorial_is_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$
  select exists (select 1 from public.admin_profiles
                 where id = (select auth.uid()) and role = 'admin')
$$;
revoke all on function public.editorial_is_admin() from public, anon, authenticated;
grant execute on function public.editorial_is_admin() to authenticated;

alter table public.editorial_authors enable row level security;
alter table public.editorial_articles enable row level security;
alter table public.editorial_release_requests enable row level security;

create policy editorial_admin_authors on public.editorial_authors for all to authenticated
  using ((select public.editorial_is_admin())) with check ((select public.editorial_is_admin()));
create policy editorial_admin_articles on public.editorial_articles for all to authenticated
  using ((select public.editorial_is_admin())) with check ((select public.editorial_is_admin()));
create policy editorial_admin_requests on public.editorial_release_requests for all to authenticated
  using ((select public.editorial_is_admin())) with check ((select public.editorial_is_admin()));

revoke all on public.editorial_authors, public.editorial_articles, public.editorial_release_requests from public, anon, authenticated;
grant select on public.editorial_authors, public.editorial_articles, public.editorial_release_requests to authenticated;
grant insert (author_id, document), update (document) on public.editorial_authors to authenticated;
grant insert (document, status), update (document, status) on public.editorial_articles to authenticated;
grant insert (article_id, operation, base_release, expected_revision), update (outcome, feedback)
  on public.editorial_release_requests to authenticated;

create function public.editorial_bump_revision()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  return new;
end $$;

create trigger editorial_author_revision before update on public.editorial_authors
  for each row execute function public.editorial_bump_revision();
create trigger editorial_article_revision before update on public.editorial_articles
  for each row execute function public.editorial_bump_revision();

create function public.editorial_freeze_request()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare
  draft public.editorial_articles%rowtype;
  author_docs jsonb;
begin
  if not public.editorial_is_admin() then
    raise exception 'Editorial administrator access required' using errcode = '42501';
  end if;
  select * into draft from public.editorial_articles where article_id = new.article_id for share;
  if not found or draft.revision <> new.expected_revision then
    raise exception 'Reload the article before preparing a release';
  end if;
  if new.operation = 'publish' and draft.status <> 'review' then
    raise exception 'Save the article for review first';
  end if;

  if new.operation = 'publish' then
    select jsonb_object_agg(author_id, document || jsonb_build_object('slug', author_id))
      into author_docs
      from public.editorial_authors
      where author_id in (draft.document->>'authorId', draft.document->>'reviewedByAuthorId');
    if author_docs is null or not (author_docs ? coalesce(draft.document->>'authorId', '')) then
      raise exception 'Select a saved author before preparing a release';
    end if;
  end if;
  new.payload := jsonb_build_object(
    'article', draft.document || jsonb_build_object('articleId', draft.article_id),
    'authors', coalesce(author_docs, '{}'::jsonb)
  );
  return new;
end $$;

create trigger editorial_release_payload before insert on public.editorial_release_requests
  for each row execute function public.editorial_freeze_request();

revoke all on function public.editorial_bump_revision(), public.editorial_freeze_request()
  from public, anon, authenticated;
commit;
