begin;

create function public.editorial_cancel_queued(p_id uuid)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if not public.editorial_is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  -- The guarded update and worker claim compete for the same row lock.
  -- A claimed request is ineligible, and a withdrawn request cannot be claimed.
  update public.editorial_release_requests
    set automation_state = null, outcome = 'withdrawn',
        feedback = 'Cancelled by an administrator before publishing.'
    where id = p_id and automation_state = 'queued' and outcome = 'pending'
      and worker_run_id is null;
  return found;
end $$;

revoke all on function public.editorial_cancel_queued(uuid) from public, anon, authenticated;
grant execute on function public.editorial_cancel_queued(uuid) to authenticated;

commit;
