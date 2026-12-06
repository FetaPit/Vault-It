// Migration 022 on a real Postgres (pglite): the Founding Member email sequence, database side (owner, 6 Dec 2026 pick "Email engine live").
// Who may be mailed, the once-only send log, the consent re-check at send time. Stand-in addresses only (example.com).
//   1  the migration runs after 021, twice, and seeds nothing
//   2  the browser roles (anon, authenticated) can read or change nothing: the table and all three functions are service-role only
//   3  candidates: only status 'confirmed' AND marketing_consent are listed; pending, unsubscribed, legacy and confirmed-without-the-tick are not
//   4  candidates carry the steps already sent, and on_plan is true for an account (same address) on a plan or a founder
//   5  claim answers true once per (person, step) and false after; steps outside 1 to 5 are refused; release lets a failed send be tried again
//   6  claim refuses a person who unsubscribed or lost consent after the list was read (the consent re-check), and records nothing
//   7  unsubscribing (waitlist_unsubscribe, the existing link) removes the person from candidates at once
//   8  deleting a list row deletes its send log
// Run: node tests/test_022.mjs   (needs @electric-sql/pglite)
import { PGlite } from '@electric-sql/pglite'; import fs from 'fs'; import { fileURLToPath } from 'url';
const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const db = new PGlite();
await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users(id uuid primary key, email text, created_at timestamptz not null default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);
const run = async (f) => { try { await db.exec(fs.readFileSync(dir + f, 'utf8')); return true; } catch (e) { fails++; console.log('FAIL: ' + f + ': ' + e.message); return false; } };
for (const f of ['001_vault_schema.sql', '002_waitlist.sql', '003_waitlist_count_fn.sql', '004_user_pins.sql', '005_vision_usage.sql', '006_vault_history.sql', '008_auth_rate_limit.sql', '009_waitlist_optin.sql', '010_vision_monthly.sql', '011_paid_gateway.sql', '013_waitlist_welcome.sql', '015_plan_tier.sql']) await run(f);
const q = async (s, p) => (await db.query(s, p)).rows;
const as = async (role, sql) => { await db.exec(`set role ${role}`); try { return { rows: await q(sql) }; } catch (e) { return { error: e.message }; } finally { await db.exec('reset role'); } };
const id = (n) => `${n}${n}${n}${n}${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}`;
const OKROW = id(1), NOCONSENT = id(2), PENDING = id(3), UNSUB = id(4), LEGACY = id(5), PLAN = id(6), FOUNDER = id(7);
const NOW = '2026-12-14T09:00:00Z';

ok(await run('022_founding_sequence.sql'), '1 migration 022 runs after 021');
ok(await run('022_founding_sequence.sql'), '1 the migration can be run twice');
ok((await q('select count(*)::int n from public.founding_sequence_sends'))[0].n === 0, '1 it seeds nothing');

await db.exec(`insert into public.waitlist(id, email, status, marketing_consent, confirmed_at) values
 ('${OKROW}', 'ok@example.com', 'confirmed', true, '2026-12-08T10:00:00Z'),
 ('${NOCONSENT}', 'noconsent@example.com', 'confirmed', false, '2026-12-08T10:00:00Z'),
 ('${PENDING}', 'pending@example.com', 'pending', true, null),
 ('${UNSUB}', 'unsub@example.com', 'unsubscribed', false, '2026-12-01T10:00:00Z'),
 ('${LEGACY}', 'legacy@example.com', 'legacy', true, null),
 ('${PLAN}', 'Plan@Example.com', 'confirmed', true, '2026-12-08T10:00:00Z'),
 ('${FOUNDER}', 'founder@example.com', 'confirmed', true, '2026-12-08T10:00:00Z');
 insert into auth.users(id, email) values ('${id(8)}', 'plan@example.com'), ('${id(9)}', 'founder@example.com');
 update public.profiles set is_pioneer = true where id = '${id(8)}';
 update public.profiles set is_founder = true where id = '${id(9)}';`);

for (const role of ['anon', 'authenticated']) {
  const r = await as(role, 'select * from public.founding_sequence_sends'); ok(!!r.error && /permission denied/i.test(r.error), `2 ${role} cannot read the send log (${r.error || 'read'})`);
  const w = await as(role, `insert into public.founding_sequence_sends(waitlist_id, step) values ('${OKROW}', 1)`); ok(!!w.error, `2 ${role} cannot write the send log`);
  for (const f of [`founding_sequence_candidates('${NOW}')`, `founding_sequence_claim('${OKROW}', 1)`, `founding_sequence_release('${OKROW}', 1)`]) {
    const c = await as(role, `select * from public.${f}`); ok(!!c.error && /permission denied/i.test(c.error), `2 ${role} cannot call ${f.split('(')[0]}`);
  }
}
const cands = async () => { await db.exec('set role service_role'); try { return await q(`select * from public.founding_sequence_candidates('${NOW}')`); } finally { await db.exec('reset role'); } };
const svc = async (sql) => { await db.exec('set role service_role'); try { return (await q(sql))[0]; } catch (e) { return { error: e.message }; } finally { await db.exec('reset role'); } };
let c = await cands(); const emails = c.map((r) => r.email.toLowerCase()).sort();
ok(JSON.stringify(emails) === JSON.stringify(['founder@example.com', 'ok@example.com', 'plan@example.com']), '3 only confirmed + marketing_consent are listed (' + emails.join(',') + ')');
const by = (e) => c.find((r) => r.email.toLowerCase() === e);
ok(by('ok@example.com').on_plan === false && by('plan@example.com').on_plan === true && by('founder@example.com').on_plan === true, '4 on_plan is true for a plan holder and a founder, matched on the lower-cased address');
ok(Array.isArray(by('ok@example.com').sent) && by('ok@example.com').sent.length === 0 && new Date(by('ok@example.com').confirmed_at).toISOString() === '2026-12-08T10:00:00.000Z', '4 candidates carry confirmed_at and an empty sent list');

ok((await svc(`select public.founding_sequence_claim('${OKROW}', 1) v`)).v === true, '5 first claim of step 1 is true');
ok((await svc(`select public.founding_sequence_claim('${OKROW}', 1) v`)).v === false, '5 second claim of step 1 is false (once only)');
ok((await svc(`select public.founding_sequence_claim('${OKROW}', 2) v`)).v === true, '5 step 2 is separate');
ok(!!(await svc(`select public.founding_sequence_claim('${OKROW}', 6) v`)).error && !!(await svc(`select public.founding_sequence_claim('${OKROW}', 0) v`)).error, '5 steps 0 and 6 are refused');
c = await cands(); ok(JSON.stringify(by('ok@example.com').sent) === '[1,2]', '4 sent steps come back as [1,2]');
await svc(`select public.founding_sequence_release('${OKROW}', 2)`);
ok((await svc(`select public.founding_sequence_claim('${OKROW}', 2) v`)).v === true, '5 after release a failed send can be claimed again');

await db.exec(`update public.waitlist set status = 'unsubscribed', marketing_consent = false where id = '${FOUNDER}'`);
ok((await svc(`select public.founding_sequence_claim('${FOUNDER}', 1) v`)).v === false, '6 claim refuses someone who unsubscribed after the list was read');
await db.exec(`update public.waitlist set marketing_consent = false where id = '${PLAN}'`);
ok((await svc(`select public.founding_sequence_claim('${PLAN}', 1) v`)).v === false, '6 claim refuses someone whose consent was withdrawn');
ok((await q(`select count(*)::int n from public.founding_sequence_sends where waitlist_id in ('${FOUNDER}','${PLAN}')`))[0].n === 0, '6 and records nothing for them');

ok((await svc(`select public.waitlist_unsubscribe('${OKROW}') v`)).v === true, '7 the existing unsubscribe runs');
c = await cands(); ok(!c.some((r) => r.email === 'ok@example.com'), '7 the unsubscribed person is no longer a candidate');

await db.exec(`delete from public.waitlist where id = '${OKROW}'`);
ok((await q('select count(*)::int n from public.founding_sequence_sends'))[0].n === 0, '8 deleting a list row deletes its send log');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
