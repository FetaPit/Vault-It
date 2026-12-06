// Migration 016 on a real Postgres (pglite): free access by a server-side list of e-mail addresses (owner, 28 Nov 2026: "I need to beable
// to access with [the owner's address] without paying"; the owner with no end date, named beta testers until launch, 22 Feb 2027, "data
// kept" when it ends). The list is private: the browser can neither read nor change it, and the one function the app may call answers for
// the caller's own address only, so it never tells anyone whether another address is listed. Stand-in addresses only (example.com).
//   1  the migration runs, twice, and seeds nothing
//   2  the owner's row with no end date answers free, until null
//   3  a tester's row ending at launch answers free with that end date before it; at the end moment and after it, not free
//   4  an address not on the list answers not free; the match ignores capitalisation in auth.users
//   5  the browser roles cannot read, add, change or delete rows, even with Supabase's default grants on new tables
//   6  anon cannot call the function; a signed-in caller cannot learn about another address (the answer is about auth.uid() only)
//   7  free access writes nothing to profiles: the account does not look paid in Stripe terms
// Run: node tests/test_016.mjs   (needs @electric-sql/pglite)
import { PGlite } from '@electric-sql/pglite'; import fs from 'fs'; import { fileURLToPath } from 'url';
const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const db = new PGlite();
const OWNER = '11111111-1111-1111-1111-111111111111', TESTER = '22222222-2222-2222-2222-222222222222', OTHER = '33333333-3333-3333-3333-333333333333', LAPSED = '44444444-4444-4444-4444-444444444444';
// auth.uid() as Supabase answers it: the signed-in caller from the request, null for anon
await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);   // Supabase's defaults: new tables and functions are granted to the browser roles
const run = async (f) => { try { await db.exec(fs.readFileSync(dir + f, 'utf8')); return true; } catch (e) { fails++; console.log('FAIL: ' + f + ': ' + e.message); return false; } };
for (const f of ['001_vault_schema.sql', '002_waitlist.sql', '003_waitlist_count_fn.sql', '004_user_pins.sql', '005_vision_usage.sql', '006_vault_history.sql', '008_auth_rate_limit.sql', '009_waitlist_optin.sql', '010_vision_monthly.sql', '011_paid_gateway.sql', '015_plan_tier.sql']) await run(f);
await db.exec(`insert into auth.users values ('${OWNER}','owner@example.com'), ('${TESTER}','Tester.One@Example.com'), ('${OTHER}','other@example.com'), ('${LAPSED}','lapsed@example.com')`);
const q = async (s, p) => (await db.query(s, p)).rows;

// 1
ok(await run('016_free_access.sql'), '1 migration 016 runs');
ok(await run('016_free_access.sql'), '1 the migration can be run twice');
ok((await q('select count(*)::int n from public.free_access'))[0].n === 0, '1 it seeds nothing (the list is private: rows are added by hand)');

// the owner's SQL editor adds the rows (as the production steps do, lower-cased)
const LAUNCH = '2027-02-22T00:00:00Z';
await db.exec(`insert into public.free_access(email, until, reason) values
  (lower('OWNER@example.com'), null, 'owner'),
  (lower('tester.one@example.com'), '${LAUNCH}', 'beta tester until launch'),
  (lower('lapsed@example.com'), now() - interval '1 day', 'beta tester, ended')`);
let bad = 0; for (const s of [`insert into public.free_access(email) values ('Mixed@Example.com')`, `insert into public.free_access(email) values ('no-at-sign')`]) { try { await db.exec(s); } catch (e) { bad++; } }
ok(bad === 2, '1 an address not in lower case, or not an address, is refused (' + bad + '/2)');

// the caller, as the app calls it
const as = async (uid, sql) => {
  await db.exec(`set role ${uid ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${uid || ''}', false);`);
  try { return { rows: await q(sql) }; } catch (e) { return { error: e.message }; } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`); }
};
const ask = async (uid) => { const r = await as(uid, 'select * from public.vi_free_access()'); return r.error ? r : r.rows; };

// 2
let r = await ask(OWNER);
ok(Array.isArray(r) && r.length === 1 && r[0].free === true && r[0].until === null, '2 the owner (no end date) is free, until null (' + JSON.stringify(r) + ')');
// 3
const beforeLaunch = Date.now() < Date.parse(LAUNCH);
r = await ask(TESTER);
if (beforeLaunch) ok(Array.isArray(r) && r[0].free === true && r[0].until && new Date(r[0].until).toISOString() === new Date(LAUNCH).toISOString(), '3 a tester before launch is free, with the end date (' + JSON.stringify(r) + ')');
else ok(Array.isArray(r) && r[0].free === false && r[0].until === null, '3 (run after launch) the tester row has ended');
// the end moment itself and after it: in one transaction now() stands still, so an end date equal to now() is the moment access ends
await db.exec(`begin; update public.free_access set until = now() where email = 'tester.one@example.com';`);
await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${TESTER}', true);`);
r = await q('select * from public.vi_free_access()'); await db.exec('reset role; commit;');
ok(r[0].free === false && r[0].until === null, '3 at the end moment the tester is no longer free (' + JSON.stringify(r) + ')');
r = await ask(LAPSED);
ok(Array.isArray(r) && r[0].free === false && r[0].until === null, '3 after the end date: not free, and the old end date is not given away (' + JSON.stringify(r) + ')');
ok((await q(`select count(*)::int n from public.free_access where email in ('tester.one@example.com', 'lapsed@example.com')`))[0].n === 2, '3 an ended row is kept ("data kept"); only the answer changes');
await db.exec(`update public.free_access set until = '${LAUNCH}' where email = 'tester.one@example.com'`);
if (beforeLaunch) { r = await ask(TESTER); ok(r[0].free === true, '4 the listed address matches whatever capitalisation auth.users holds (Tester.One@Example.com)'); }
// 4
r = await ask(OTHER);
ok(Array.isArray(r) && r.length === 1 && r[0].free === false && r[0].until === null, '4 an address not on the list: not free (' + JSON.stringify(r) + ')');
r = await ask('55555555-5555-5555-5555-555555555555');   // a sign-in with no auth.users row
ok(Array.isArray(r) && r[0].free === false, '4 an unknown caller: not free');

// 5 the browser roles cannot touch the list
for (const role of [OTHER, null]) {
  const who = role ? 'a signed-in caller' : 'anon';
  const sel = await as(role, 'select * from public.free_access');
  ok(!!sel.error || (sel.rows && sel.rows.length === 0), '5 ' + who + ' cannot read the list (' + (sel.error ? 'refused' : sel.rows.length + ' rows') + ')');
  const ins = await as(role, `insert into public.free_access(email) values ('${role ? 'other' : 'anon'}@example.com') returning email`);
  ok(!!ins.error, '5 ' + who + ' cannot add itself to the list');
  const upd = await as(role, `update public.free_access set until = null where email = 'tester.one@example.com' returning email`);
  ok(!!upd.error || upd.rows.length === 0, '5 ' + who + ' cannot change a row');
  const del = await as(role, `delete from public.free_access where email = 'owner@example.com' returning email`);
  ok(!!del.error || del.rows.length === 0, '5 ' + who + ' cannot delete a row');
}
ok((await q('select count(*)::int n from public.free_access'))[0].n === 3 && (await q(`select until from public.free_access where email = 'tester.one@example.com'`))[0].until !== null, '5 the list is unchanged after the attempts');
ok((await q(`select relrowsecurity from pg_class where oid = 'public.free_access'::regclass`))[0].relrowsecurity === true, '5 row level security is on');
const grants = await q(`select grantee, privilege_type from information_schema.role_table_grants where table_schema = 'public' and table_name = 'free_access' and grantee in ('anon', 'authenticated')`);
ok(grants.length === 0, '5 no table grant to anon or authenticated (' + JSON.stringify(grants) + ')');

// 6 anon cannot call it; nobody can ask about someone else
r = await ask(null);
ok(r && r.error && /permission denied/i.test(r.error), '6 anon cannot call vi_free_access (' + (r.error || JSON.stringify(r)) + ')');
const args = await q(`select pronargs from pg_proc where proname = 'vi_free_access'`);
ok(args.length === 1 && args[0].pronargs === 0, '6 the function takes no address: it answers only for the signed-in caller');
const secdef = await q(`select prosecdef, proconfig from pg_proc where proname = 'vi_free_access'`);
ok(secdef[0].prosecdef === true && (secdef[0].proconfig || []).some((c) => /^search_path=/.test(c)), '6 SECURITY DEFINER with a fixed search_path');
const ex = await q(`select has_function_privilege('anon', 'public.vi_free_access()', 'execute') a, has_function_privilege('authenticated', 'public.vi_free_access()', 'execute') u`);
ok(ex[0].a === false && ex[0].u === true, '6 execute: authenticated yes, anon no');

// 7 nothing in profiles changes: free access is not a payment
const prof = (await q(`select is_pioneer, is_founder, plan, tier, billing, paid_until, stripe_synced_at from public.profiles where id = $1`, [OWNER]))[0];
ok(prof && prof.is_pioneer === false && prof.is_founder === false && prof.plan === null && prof.tier === null && prof.paid_until === null && prof.stripe_synced_at === null, '7 the free-access account\'s profile is untouched: not paid in Stripe terms (' + JSON.stringify(prof) + ')');

console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
