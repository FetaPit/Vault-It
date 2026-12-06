-- Vault-It: 3D model files on every device (owner, 29 Nov 2026: "If a user uploads a 3d model it needs to be accessible on all logins and devices";
-- answers: size limit "25 MB per model", bigger files stay on that device with a note; production bucket and rules "Yes, after QC").
-- Seeds NOTHING (no object, no row but the bucket's own). Safe to run twice. Needs nothing from 001 to 020.
--
--   storage bucket "models"  PRIVATE (public = false: there is no public address for any file in it; every read needs the owner's own sign-in).
--                            file_size_limit 26214400 bytes = 25 x 1024 x 1024, the same 25 MB the app checks (I3D_CLOUD_MAX in src/app/assets/item-3d.js).
--                            allowed_mime_types: the six formats the app accepts (I3D_EXT): model/gltf-binary (.glb), model/gltf+json (.gltf),
--                            model/stl (.stl), model/obj (.obj), model/3mf (.3mf), application/octet-stream (.fbx, which has no registered type).
--   storage.objects policies (bucket "models" only, role authenticated only): select, insert, update and delete an object ONLY when the first folder of
--                            its name is the caller's own account id. The app names every file <account id>/<wi|li>-<item id>/<sha-256 of the file>.<ext>.
--                            anon gets no policy, so nothing. Policies on other buckets are not touched.
-- Account deletion: Supabase refuses SQL deletes on storage tables, so the pin-auth function ('delete') removes the caller's folder through the Storage API
-- before the data and the sign-in go (supabase/functions/pin-auth). Deploy pin-auth AFTER this migration.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('models', 'models', false, 26214400,
        array['model/gltf-binary', 'model/gltf+json', 'model/stl', 'model/obj', 'model/3mf', 'application/octet-stream'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "models: read own folder" on storage.objects;
create policy "models: read own folder" on storage.objects
  for select to authenticated
  using (bucket_id = 'models' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "models: add to own folder" on storage.objects;
create policy "models: add to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'models' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "models: replace in own folder" on storage.objects;
create policy "models: replace in own folder" on storage.objects
  for update to authenticated
  using (bucket_id = 'models' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'models' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "models: delete from own folder" on storage.objects;
create policy "models: delete from own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'models' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Check after applying (read-only):
--   select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'models';
--   select policyname, cmd, roles from pg_policies where schemaname = 'storage' and tablename = 'objects' order by policyname;
-- Any OTHER permissive policy on storage.objects that is not limited to its own bucket would also apply to "models": the query above shows them.
