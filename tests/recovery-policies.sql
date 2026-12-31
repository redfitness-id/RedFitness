-- Disposable fixture after applying migrations, base seeds twice, and recovery-fixtures.sql.
begin;

do $$
begin
  if (select count(*) from public.clubs) <> 8
      or (select count(distinct slug) from public.clubs) <> 8
      or (select slug from public.clubs where id = 'd78ff3b2-f6da-4f14-bb61-2af82b7442d9') <> 'bogor'
      or not exists (select 1 from public.clubs where slug = 'taman-palem' and whatsapp_number is null)
      or (select count(*) from public.editorial_articles where status = 'draft') <> 8
      or (select count(*) from public.editorial_authors) <> 1
      or (select count(*) from public.banners) <> 9
      or (select count(distinct page_key) from public.page_content) <> 9
      or exists (select 1 from public.editorial_public_catalog)
      or exists (select 1 from public.classes)
      or exists (select 1 from public.schedules)
      or exists (select 1 from public.registrations) then
    raise exception 'Unexpected repeatable recovery seed inventory';
  end if;

  if not exists (select 1 from storage.buckets where id = 'fitness-assets' and public)
      or has_table_privilege('anon', 'public.registrations', 'SELECT,INSERT')
      or has_table_privilege('authenticated', 'public.registrations', 'INSERT')
      or has_table_privilege('service_role', 'public.registrations', 'INSERT')
      or has_table_privilege('authenticated', 'public.admin_profiles', 'INSERT,UPDATE,DELETE')
      or has_function_privilege('anon','public.rf_record_registration(text,text,text,text,uuid,text)','EXECUTE')
      or has_function_privilege('authenticated','public.rf_record_registration(text,text,text,text,uuid,text)','EXECUTE') then
    raise exception 'Unexpected database permissions';
  end if;
end $$;

set local role service_role;
do $$
begin
  if not public.rf_record_registration('Synthetic', null, 'test@example.invalid', null, null, 'free_trial')
      or public.rf_record_registration('Synthetic', null, 'test@example.invalid', null, null, 'free_trial') then
    raise exception 'Intake did not acknowledge exactly one insert';
  end if;
  begin
    perform public.rf_record_registration('Synthetic', null, 'invalid-club@example.invalid', null,
      '99999999-9999-4999-8999-999999999999', 'free_trial');
    raise exception 'Nonexistent club accepted';
  exception when foreign_key_violation then null;
  end;
end $$;
reset role;

set local role anon;
do $$
begin
  if (select count(*) from public.clubs) <> 8 or not exists (select 1 from public.banners)
    or not exists (select 1 from public.page_content) then
    raise exception 'Public read failed';
  end if;
  perform * from public.classes;
  perform * from public.schedules;
  begin
    insert into storage.objects(bucket_id,name) values ('fitness-assets','clubs/anon.png');
    raise exception 'Anonymous upload allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"55555555-5555-4555-8555-555555555555","user_metadata":{"role":"admin"}}', true);
do $$
begin
  if public.rf_staff_role() is not null or exists (select 1 from public.admin_profiles)
      or exists (select 1 from public.registrations) then
    raise exception 'Unprovisioned staff saw protected rows';
  end if;
  begin
    insert into public.admin_profiles(id,role) values (auth.uid(),'admin');
    raise exception 'Self-provisioning allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.page_content(page_key,section_key) values ('fake','fake');
    raise exception 'Unauthorized CMS write allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.schedules(club_id,class_id,day_of_week,start_time)
      values ('d78ff3b2-f6da-4f14-bb61-2af82b7442d9','12345678-abcd-4000-8000-123456789abc','Senin','09:00');
    raise exception 'Unauthorized schedule write allowed';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111"}', true);
do $$
begin
  if public.rf_staff_role() <> 'admin' or (select count(*) from public.admin_profiles) <> 1
    or (select count(*) from public.registrations) <> 1 then
    raise exception 'Admin read failed';
  end if;
  insert into public.classes (id,title) values ('12345678-abcd-4000-8000-123456789abc','Synthetic Class');
  insert into public.banners (page_key,image_url) values ('home','https://fixture.invalid/banner.png')
    on conflict (page_key) do update set image_url = excluded.image_url;
  insert into public.page_content (page_key,section_key,content) values ('fixture','fixture','{}')
    on conflict (page_key,section_key) do update set content = excluded.content;
  insert into storage.objects(bucket_id,name) values ('fitness-assets','clubs/admin.png');
  begin
    insert into storage.objects(bucket_id,name) values ('fitness-assets','other/admin.png');
    raise exception 'Out-of-scope upload allowed';
  exception when insufficient_privilege then null;
  end;
  delete from public.registrations where email = 'test@example.invalid';
  if not found then raise exception 'Admin deletion failed'; end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222"}', true);
do $$
declare
  schedule_id uuid;
begin
  if public.rf_staff_role() <> 'schedule_manager' or exists (select 1 from public.registrations) then
    raise exception 'Invalid scheduler access';
  end if;
  insert into public.schedules(club_id,class_id,day_of_week,start_time)
    values ('d78ff3b2-f6da-4f14-bb61-2af82b7442d9','12345678-abcd-4000-8000-123456789abc','Senin','09:00')
    returning id into schedule_id;
  update public.schedules set start_time = '10:00' where id = schedule_id;
  if not found then raise exception 'Scheduler update failed'; end if;
  delete from public.schedules where id = schedule_id;
  if not found then raise exception 'Scheduler delete failed'; end if;
  update public.clubs set name = 'Unauthorized' where slug = 'bogor';
  if found then raise exception 'Scheduler updated club'; end if;
  begin
    insert into storage.objects(bucket_id,name) values ('fitness-assets','banners/scheduler.png');
    raise exception 'Scheduler upload allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
