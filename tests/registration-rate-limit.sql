-- Run after the migrations against an empty, disposable registrations table.
begin;

do $$
begin
  if exists (select 1 from public.registrations) then
    raise exception 'The rate-limit fixture requires an empty registrations table';
  end if;
  if has_function_privilege('anon', 'public.rf_record_registration(text,text,text,text,uuid,text)', 'execute')
     or has_function_privilege('authenticated', 'public.rf_record_registration(text,text,text,text,uuid,text)', 'execute') then
    raise exception 'Intake became accessible to browser roles';
  end if;
end $$;

set local role service_role;
do $$
declare
  attempt integer;
begin
  for attempt in 1..3 loop
    if not public.rf_record_registration('Synthetic ' || attempt, null, 'same@example.invalid', null, null, 'free_trial') then
      raise exception 'Valid request rejected before the address quota';
    end if;
  end loop;
  begin
    perform public.rf_record_registration('Synthetic fourth', null, 'same@example.invalid', null, null, 'free_trial');
    raise exception 'Address quota was bypassed';
  exception when sqlstate 'PT429' then null;
  end;
  if public.rf_record_registration('Synthetic 1', null, 'same@example.invalid', null, null, 'free_trial') then
    raise exception 'Retry at the address quota inserted a duplicate';
  end if;

  for attempt in 4..60 loop
    if not public.rf_record_registration('Synthetic', null, 'other' || attempt || '@example.invalid', null, null, 'free_trial') then
      raise exception 'Valid request rejected before the shared quota';
    end if;
  end loop;
  begin
    perform public.rf_record_registration('Synthetic', null, 'new@example.invalid', null, null, 'free_trial');
    raise exception 'Shared quota was bypassed with a fresh address';
  exception when sqlstate 'PT429' then null;
  end;
  if public.rf_record_registration('Synthetic 1', null, 'same@example.invalid', null, null, 'free_trial') then
    raise exception 'Retry at the shared quota inserted a duplicate';
  end if;
end $$;
reset role;

do $$
begin
  if (select count(*) from public.registrations) <> 60 then
    raise exception 'Rejected or duplicate requests changed the saved count';
  end if;
end $$;
update public.registrations set created_at = clock_timestamp() - interval '16 minutes';
set local role service_role;
do $$
begin
  if not public.rf_record_registration('Synthetic 1', null, 'same@example.invalid', null, null, 'free_trial') then
    raise exception 'Expired quota prevented a legitimate new submission';
  end if;
end $$;
rollback;
