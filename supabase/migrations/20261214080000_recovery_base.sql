begin;

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  club_key text not null unique check (btrim(club_key) <> ''),
  slug text unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  city text,
  address text,
  image_url text,
  whatsapp_number text
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  title text not null check (btrim(title) <> ''),
  category_full text,
  category_filter text,
  category text,
  duration integer check (duration > 0),
  level text,
  image_url text,
  is_featured boolean not null default false
);

create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id),
  class_id uuid not null references public.classes(id),
  trainer_name text,
  day_of_week text not null check (day_of_week in ('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu')),
  start_time time without time zone not null check (start_time < time '24:00')
);
create index schedules_club_day_time on public.schedules (club_id, day_of_week, start_time);
create index schedules_class on public.schedules (class_id);

create table public.registrations (
  id bigint generated always as identity primary key,
  first_name text not null check (char_length(first_name) between 1 and 100),
  last_name text check (char_length(last_name) <= 100),
  email text not null check (char_length(email) between 3 and 254),
  phone text check (char_length(phone) <= 32),
  club_id uuid references public.clubs(id) on delete set null,
  source text not null default 'free_trial' check (source in ('free_trial', 'whatsapp')),
  created_at timestamptz not null default now()
);
create index registrations_created_at on public.registrations (created_at desc);
create index registrations_email_created_at on public.registrations (email, created_at desc);
create index registrations_club on public.registrations (club_id);

create table public.banners (
  id bigint generated always as identity primary key,
  page_key text not null unique check (btrim(page_key) <> ''),
  image_url text,
  updated_at timestamptz not null default now()
);

create table public.page_content (
  id bigint generated always as identity primary key,
  page_key text not null check (btrim(page_key) <> ''),
  section_key text not null check (btrim(section_key) <> ''),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  updated_at timestamptz not null default now(),
  unique (page_key, section_key)
);

create table public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'schedule_manager'))
);

-- Reset platform default grants for application objects before granting only the
-- operations the app uses. The intake RPC runs as the migration owner.
revoke all on public.clubs, public.classes, public.schedules, public.banners, public.page_content,
  public.registrations, public.admin_profiles from public, anon, authenticated, service_role;
revoke all on sequence public.banners_id_seq, public.page_content_id_seq,
  public.registrations_id_seq from public, anon, authenticated, service_role;

grant select on public.clubs, public.classes, public.schedules, public.banners, public.page_content to anon, authenticated;
grant insert, update, delete on public.clubs, public.classes, public.schedules to authenticated;
grant insert, update on public.banners, public.page_content to authenticated;
grant select, delete on public.registrations to authenticated;
grant select on public.admin_profiles to authenticated;
grant select on public.clubs, public.admin_profiles to service_role;

alter table public.clubs enable row level security;
alter table public.classes enable row level security;
alter table public.schedules enable row level security;
alter table public.banners enable row level security;
alter table public.page_content enable row level security;
alter table public.registrations enable row level security;
alter table public.admin_profiles enable row level security;

create policy read_own_profile on public.admin_profiles for select to authenticated
  using (id = (select auth.uid()));

-- SECURITY INVOKER honors the self-only profile policy. Only the database
-- operator can provision a role. Existing editorial helpers use the same profile.
create function public.rf_staff_role() returns text
language sql stable security invoker set search_path = ''
as $$ select role from public.admin_profiles where id = (select auth.uid()) $$;
revoke all on function public.rf_staff_role() from public, anon, authenticated, service_role;
grant execute on function public.rf_staff_role() to authenticated;

create policy public_read on public.clubs for select to anon, authenticated using (true);
create policy public_read on public.classes for select to anon, authenticated using (true);
create policy public_read on public.schedules for select to anon, authenticated using (true);
create policy public_read on public.banners for select to anon, authenticated using (true);
create policy public_read on public.page_content for select to anon, authenticated using (true);

create policy admin_write on public.clubs for all to authenticated
  using ((select public.rf_staff_role()) = 'admin')
  with check ((select public.rf_staff_role()) = 'admin');
create policy admin_write on public.classes for all to authenticated
  using ((select public.rf_staff_role()) = 'admin')
  with check ((select public.rf_staff_role()) = 'admin');
create policy staff_write on public.schedules for all to authenticated
  using ((select public.rf_staff_role()) in ('admin', 'schedule_manager'))
  with check ((select public.rf_staff_role()) in ('admin', 'schedule_manager'));

create policy admin_insert on public.banners for insert to authenticated
  with check ((select public.rf_staff_role()) = 'admin');
create policy admin_update on public.banners for update to authenticated
  using ((select public.rf_staff_role()) = 'admin')
  with check ((select public.rf_staff_role()) = 'admin');
create policy admin_insert on public.page_content for insert to authenticated
  with check ((select public.rf_staff_role()) = 'admin');
create policy admin_update on public.page_content for update to authenticated
  using ((select public.rf_staff_role()) = 'admin')
  with check ((select public.rf_staff_role()) = 'admin');

create policy admin_read on public.registrations for select to authenticated
  using ((select public.rf_staff_role()) = 'admin');
create policy admin_delete on public.registrations for delete to authenticated
  using ((select public.rf_staff_role()) = 'admin');

commit;
