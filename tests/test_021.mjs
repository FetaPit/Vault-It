// Migration 021 on a real Postgres (pglite): the private "models" bucket for users' own 3D files (owner, 29 Nov 2026: "If a user uploads a 3d model it needs
// to be accessible on all logins and devices"; "25 MB per model"). Stand-in accounts only.
// pglite has no Supabase Storage, so this test builds a minimal stand-in of Supabase's storage schema first (storage.buckets, storage.objects with row level
// security on and the same grants Supabase gives anon and authenticated, and storage.foldername() as Supabase defines it). The Storage API's own checks (file
// size, mime type) are not emulated: the test checks the bucket row that feeds them.
//   1  runs twice; seeds nothing (no object; one bucket row); a bucket made public by hand before is put back to private with the 25 MB limit
//   2  bucket: public false, file_size_limit 26214400 (25 x 1024 x 1024, the app's I3D_CLOUD_MAX), exactly the six 3D types the app accepts
//   3  user A can add, read, list, replace and delete objects under A/ only; cannot read, list, add, replace, move into or delete anything under B/
//   4  nothing outside an own folder: a file at the bucket's top level, or in another bucket, is refused by these policies
//   5  anon: reads nothing, adds nothing, changes nothing, deletes nothing
//   6  four policies, all for authenticated only, all limited to bucket "models"; running twice leaves four
// Hand-worked (3): A = ...a1, B = ...b2. A inserts 'A/wi-11/<sha>.glb' -> allowed (foldername = {A, wi-11}, [1] = A = auth.uid()). A inserts 'B/wi-11/x.glb'
// -> refused (B <> A). A selects all of "models" -> 1 row (its own), never B's. A deletes B's file -> 0 rows deleted, B still has 1.
// Run: node tests/test_021.mjs   (needs @electric-sql/pglite)
import { PGlite } from '@electric-sql/pglite'; import fs from 'fs'; import { fileURLToPath } from 'url';
const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const A = '00000000-0000-4000-8000-0000000000a1', B = '00000000-0000-4000-8000-0000000000b2';
const SHA = 'ab'.repeat(32);
const STANDIN = `create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated, service_role;
create schema storage;
create table storage.buckets (id text primary key, name text not null, owner uuid, public boolean default false, file_size_limit bigint, allowed_mime_types text[],
  created_at timestamptz default now(), updated_at timestamptz default now());
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text, owner uuid, owner_id text,
  metadata jsonb, created_at timestamptz default now(), updated_at timestamptz default now(), unique (bucket_id, name));
create function storage.foldername(name text) returns text[] language plpgsql as $f$
declare _parts text[]; begin select string_to_array(name, '/') into _parts; return _parts[1:array_length(_parts, 1) - 1]; end $f$;
alter table storage.objects enable row level security; alter table storage.buckets enable row level security;
grant usage on schema storage to anon, authenticated, service_role;
grant all on storage.objects to anon, authenticated, service_role; grant all on storage.buckets to anon, authenticated, service_role;
grant execute on function storage.foldername(text) to anon, authenticated, service_role;
insert into auth.users values ('${A}', 'a@example.com'), ('${B}', 'b@example.com');`;
const mk = async (pre) => { const db = new PGlite(); await db.exec(STANDIN); if (pre) await db.exec(pre); return db; };
const run = async (db) => { try { await db.exec(fs.readFileSync(dir + '021_model_files.sql', 'utf8')); return true; } catch (e) { console.log('   ' + e.message); return false; } };
const as = async (db, uid, sql, params) => {   // uid null = anon; the sign-in is set as PostgREST does
  await db.exec(`set role ${uid ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${uid || ''}', false);`);
  try { const r = await db.query(sql, params); return { rows: r.rows, n: r.affectedRows }; } catch (e) { return { error: e.message }; }
  finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`); }
};
const put = (db, uid, name, bucket) => as(db, uid, 'insert into storage.objects(bucket_id, name, owner_id) values ($1, $2, $3)', [bucket || 'models', name, uid]);
const count = async (db, pre) => (await db.query(`select count(*)::int n from storage.objects where bucket_id = 'models' and name like $1`, [pre + '%'])).rows[0].n;

// ── 1 and 2
const db = await mk();
ok(await run(db), '1 migration 021 runs');
ok(await run(db), '1 the migration can be run twice');
const bk = (await db.query(`select id, public, file_size_limit, allowed_mime_types from storage.buckets`)).rows;
ok(bk.length === 1 && bk[0].id === 'models', '1 it makes exactly one bucket, "models" (' + bk.map(b => b.id) + ')');
ok((await db.query('select count(*)::int n from storage.objects')).rows[0].n === 0, '1 it seeds no object');
ok(bk[0].public === false, '2 the bucket is private (public = false)');
ok(Number(bk[0].file_size_limit) === 26214400 && 26214400 === 25 * 1024 * 1024, '2 the bucket limit is 25 MB = 26214400 bytes (got ' + bk[0].file_size_limit + ')');
const want = ['application/octet-stream', 'model/3mf', 'model/gltf+json', 'model/gltf-binary', 'model/obj', 'model/stl'];
ok(JSON.stringify([...bk[0].allowed_mime_types].sort()) === JSON.stringify(want), '2 only the six 3D types the app accepts ' + JSON.stringify(bk[0].allowed_mime_types));
const app = fs.readFileSync(fileURLToPath(new URL('../src/app/assets/item-3d.js', import.meta.url)), 'utf8');
ok(/I3D_CLOUD_MAX\s*=\s*25\s*\*\s*1048576/.test(app), '2 the app checks the same 25 MB (I3D_CLOUD_MAX = 25*1048576)');
const mimes = (app.match(/var I3D_MIME=\{([^}]*)\}/) || [])[1] || '';
ok(want.every(t => mimes.includes("'" + t + "'")) && (mimes.match(/:'/g) || []).length === 6, '2 the app sends one of those six types for each of its six formats');
const hand = await mk(`insert into storage.buckets(id, name, public, file_size_limit) values ('models', 'models', true, null);`);
ok(await run(hand), '1 runs over a bucket made by hand');
const hb = (await hand.query(`select public, file_size_limit from storage.buckets where id = 'models'`)).rows[0];
ok(hb.public === false && Number(hb.file_size_limit) === 26214400, '1 a bucket made public by hand is put back to private, 25 MB ' + JSON.stringify(hb));

// ── 3 own folder only
let r = await put(db, A, `${A}/wi-11/${SHA}.glb`); ok(!r.error, '3 A adds a file to its own folder ' + (r.error || ''));
r = await put(db, B, `${B}/li-21/${SHA}.stl`); ok(!r.error, '3 B adds a file to its own folder ' + (r.error || ''));
r = await put(db, A, `${B}/wi-11/x.glb`); ok(!!r.error && /row-level security/i.test(r.error), '3 A cannot add a file to B\'s folder (' + r.error + ')');
ok(await count(db, B + '/') === 1, '3 …so B\'s folder still has one file');
r = await as(db, A, `select name from storage.objects where bucket_id = 'models'`);
ok(r.rows && r.rows.length === 1 && r.rows[0].name.startsWith(A + '/'), '3 A lists the bucket and sees only its own file ' + JSON.stringify(r.rows));
r = await as(db, A, `select name from storage.objects where bucket_id = 'models' and name = $1`, [`${B}/li-21/${SHA}.stl`]);
ok(r.rows && r.rows.length === 0, '3 A cannot read B\'s file by its exact name');
r = await as(db, A, `select name from storage.objects where bucket_id = 'models' and name like $1`, [B + '/%']);
ok(r.rows && r.rows.length === 0, '3 A cannot list B\'s folder');
r = await as(db, A, `update storage.objects set metadata = '{"size":1}' where bucket_id = 'models' and name like $1`, [B + '/%']);
ok(!r.error && r.n === 0, '3 A cannot replace B\'s file (0 rows changed)');
r = await as(db, A, `update storage.objects set metadata = '{"size":2}' where name = $1`, [`${A}/wi-11/${SHA}.glb`]);
ok(!r.error && r.n === 1, '3 A can replace its own file (upsert) ' + (r.error || ''));
r = await as(db, A, `update storage.objects set name = $2 where name = $1`, [`${A}/wi-11/${SHA}.glb`, `${B}/wi-11/${SHA}.glb`]);
ok(!!r.error && /row-level security/i.test(r.error), '3 A cannot move its file into B\'s folder (' + r.error + ')');
r = await as(db, A, `delete from storage.objects where name like $1`, [B + '/%']);
ok(!r.error && r.n === 0 && await count(db, B + '/') === 1, '3 A cannot delete B\'s file (0 rows deleted, B keeps 1)');
r = await as(db, B, `select name from storage.objects where bucket_id = 'models'`);
ok(r.rows && r.rows.length === 1 && r.rows[0].name.startsWith(B + '/'), '3 B sees only its own file');

// ── 4 nothing outside an own folder
r = await put(db, A, `${SHA}.glb`); ok(!!r.error, '4 a file at the top of the bucket (no folder) is refused');
r = await put(db, A, `${A}`); ok(!!r.error, '4 a name that is only the account id (no folder) is refused');
await db.exec(`insert into storage.buckets(id, name, public) values ('other', 'other', false)`);
r = await put(db, A, `${A}/wi-11/${SHA}.glb`, 'other'); ok(!!r.error, '4 these policies give nothing in another bucket');

// ── 5 anon
r = await as(db, null, `select name from storage.objects`); ok(r.rows && r.rows.length === 0, '5 anon reads nothing');
r = await put(db, null, `${A}/wi-11/anon.glb`); ok(!!r.error, '5 anon cannot add a file, even to a real account\'s folder');
r = await as(db, null, `update storage.objects set metadata = '{}'`); ok(!r.error && r.n === 0, '5 anon changes nothing');
r = await as(db, null, `delete from storage.objects`); ok(!r.error && r.n === 0, '5 anon deletes nothing');
ok(await count(db, A + '/') === 1 && await count(db, B + '/') === 1, '5 both files are still there');

// own delete last
r = await as(db, A, `delete from storage.objects where name = $1`, [`${A}/wi-11/${SHA}.glb`]);
ok(!r.error && r.n === 1 && await count(db, A + '/') === 0, '3 A can delete its own file');

// ── 6 the policies
const pol = (await db.query(`select policyname, cmd, roles::text roles, qual, with_check from pg_policies where schemaname = 'storage' and tablename = 'objects' order by policyname`)).rows;
ok(pol.length === 4, '6 four policies on storage.objects, also after a second run (' + pol.length + ')');
ok(pol.every(p => p.roles === '{authenticated}'), '6 every policy is for authenticated only ' + pol.map(p => p.roles));
ok(JSON.stringify(pol.map(p => p.cmd).sort()) === JSON.stringify(['DELETE', 'INSERT', 'SELECT', 'UPDATE']), '6 one each for select, insert, update, delete');
ok(pol.every(p => [p.qual, p.with_check].filter(Boolean).every(x => /bucket_id = 'models'/.test(x) && /foldername/.test(x) && /auth\.uid\(\)/.test(x))), '6 every rule is limited to bucket "models" and the caller\'s own folder');

console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
