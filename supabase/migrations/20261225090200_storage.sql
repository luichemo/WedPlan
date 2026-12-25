-- ფაილები. ორივე bucket საჯაროა: ფაილი შემთხვევითი სახელით იხსნება, მაგრამ სიის ნახვა მხოლოდ წყვილს შეუძლია.
-- გზა ყოველთვის: <slug>/<uuid>.<ext>

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('gallery', 'gallery', true, 15728640,
   array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'audio/mpeg', 'audio/mp4', 'audio/x-m4a']),
  ('moments', 'moments', true, 52428800,
   array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'video/mp4', 'video/quicktime'])
on conflict (id) do update set
  public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "wedplan couple reads files" on storage.objects for select to authenticated
  using (bucket_id in ('gallery', 'moments') and split_part(name, '/', 1) in (select private.my_slugs()));

create policy "wedplan couple uploads gallery" on storage.objects for insert to authenticated
  with check (bucket_id = 'gallery' and split_part(name, '/', 1) in (select private.my_slugs()));

create policy "wedplan couple deletes files" on storage.objects for delete to authenticated
  using (bucket_id in ('gallery', 'moments') and split_part(name, '/', 1) in (select private.my_slugs()));

create policy "wedplan guests upload moments" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'moments' and private.can_add_moment(name));
