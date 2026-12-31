begin;

create function public.rf_record_registration(
  p_first_name text, p_last_name text, p_email text, p_phone text, p_club_id uuid, p_source text
)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  -- Serialize retries of the same normalized submission. Exact equality below
  -- resolves hash collisions. Later legitimate submissions can still proceed.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    pg_catalog.jsonb_build_array(p_first_name, p_last_name, p_email, p_phone, p_club_id, p_source)::text, 0
  ));
  if exists (
    select 1 from public.registrations
    where email = p_email
      and first_name = p_first_name and last_name is not distinct from p_last_name
      and phone is not distinct from p_phone and club_id is not distinct from p_club_id
      and source = p_source and created_at >= pg_catalog.clock_timestamp() - interval '15 minutes'
  ) then
    return false;
  end if;
  insert into public.registrations (first_name, last_name, email, phone, club_id, source)
    values (p_first_name, p_last_name, p_email, p_phone, p_club_id, p_source);
  return true;
end
$$;

revoke all on function public.rf_record_registration(text, text, text, text, uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.rf_record_registration(text, text, text, text, uuid, text) to service_role;

commit;
