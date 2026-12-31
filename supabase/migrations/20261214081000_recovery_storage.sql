begin;

-- Public delivery by a known object URL. No client list, replacement or deletion
-- policy is needed for the existing upload flow (unique names, upsert disabled).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fitness-assets', 'fitness-assets', true, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/apng']);

-- Supabase manages shared Storage schema grants and enables object RLS.
create policy rf_admin_upload on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fitness-assets'
    and (select public.rf_staff_role()) = 'admin'
    and name ~ '^(clubs|classes|banners)/[^/]+$'
  );

commit;
