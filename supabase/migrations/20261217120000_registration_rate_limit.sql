begin;

-- Keep the existing signature, result and service-role grant. A single short
-- transaction lock makes the recent-row quotas and duplicate check atomic
-- across Edge instances. Both quota queries use existing registration indexes.
create or replace function public.rf_record_registration(
  p_first_name text, p_last_name text, p_email text, p_phone text, p_club_id uuid, p_source text
)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  submitted_at timestamptz;
  window_start timestamptz;
begin
  perform pg_catalog.pg_advisory_xact_lock(206129, 2);
  submitted_at := pg_catalog.clock_timestamp();
  window_start := submitted_at - interval '15 minutes';

  -- Retries of saved submissions succeed even when either quota is full.
  if exists (
    select 1 from public.registrations
    where email = p_email
      and first_name = p_first_name and last_name is not distinct from p_last_name
      and phone is not distinct from p_phone and club_id is not distinct from p_club_id
      and source = p_source and created_at >= window_start
  ) then
    return false;
  end if;

  if exists (
    select 1 from public.registrations
    where email = p_email and created_at >= window_start
    offset 2 limit 1
  ) or exists (
    select 1 from public.registrations
    where created_at >= window_start
    offset 59 limit 1
  ) then
    raise sqlstate 'PT429' using message = 'Registration rate limit reached';
  end if;

  insert into public.registrations (first_name, last_name, email, phone, club_id, source, created_at)
    values (p_first_name, p_last_name, p_email, p_phone, p_club_id, p_source, submitted_at);
  return true;
end
$$;

commit;
