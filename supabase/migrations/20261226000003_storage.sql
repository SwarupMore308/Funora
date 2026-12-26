-- Storage buckets. Photos are private and reach visitors only through /api/media/<id>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('creation-assets', 'creation-assets', false, 2097152, array['image/webp', 'image/jpeg', 'image/png']),
  ('avatars', 'avatars', true, 524288, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.can_upload(p_bucket text, p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select split_part(p_name, '/', 1) = (select auth.uid())::text
    and not (select is_suspended from public.profiles where id = (select auth.uid()))
    and (select count(*) from storage.objects o where o.bucket_id = p_bucket and split_part(o.name, '/', 1) = (select auth.uid())::text) < 300;
$$;
revoke execute on function public.can_upload(text, text) from public, anon;
grant execute on function public.can_upload(text, text) to authenticated;

create policy "funora owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id in ('creation-assets', 'avatars') and public.can_upload(bucket_id, name));
create policy "funora owner reads" on storage.objects for select to authenticated
  using (bucket_id in ('creation-assets', 'avatars') and split_part(name, '/', 1) = (select auth.uid())::text);
create policy "funora owner deletes" on storage.objects for delete to authenticated
  using (bucket_id in ('creation-assets', 'avatars') and split_part(name, '/', 1) = (select auth.uid())::text);
