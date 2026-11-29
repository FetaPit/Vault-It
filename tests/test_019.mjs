// Migration 019 on a real Postgres (pglite): the trial reminder emails, day 23 and day 29 (owner, 28 and 29 Nov 2026: "Reminder emails on day 23
// and day 29 from hello@vault-it.co", tone "Progress-led", app emails through Resend). The database side only: who is a candidate, the
// once-only record, the opt-out. Stand-in addresses only (example.com). The schedule is not in the migration (it needs a secret):
// docs/TRIAL_REMINDERS_DEPLOY.sql.
//   1  the migration runs after 017, twice, and seeds nothing
//   2  the browser roles (anon, authenticated) can read or change nothing: both tables and all four functions are service-role only
//   3  trial_reminder_claim answers true once per (user, kind) and false after; the other kind is separate; a bad kind is refused by the table
//   4  trial_reminder_release lets a failed send be tried again
//   5  trial_reminder_candidates: a running trial is listed with its address and the facts the function needs (on a plan, on the free-access
//      list, opted out, kinds already sent); an ended trial, a trial under 22 days old, and an account with no trial are not listed
//   6  trial_reminder_stop records the opt-out once and is safe to repeat; the candidate then shows opted_out
//   7  deleting the account deletes its reminder rows and its opt-out (nothing is kept about a deleted person)
// Hand-worked: with p_now = 2026-12-25 12:00 UTC a trial that started 2026-12-02 14:05 UTC is 22 days 21 h old (listed), one that started
// 2026-12-04 is 20 days old (not listed), and a trial whose ends_at is 2026-12-25 12:00 exactly is over (not listed).
// Run: node tests/test_019.mjs   (needs @electric-sql/pglite)
import { PGlite } from '@electric-sql/pglite'; import fs from 'fs'; import { fileURLToPath } from 'url';
const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const db = new PGlite();
const id = (n) => `${n}${n}${n}${n}${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}`;
const A = id(1), B = id(2), YOUNG = id(3), OVER = id(4), PLAN = id(5), LISTED = id(6), NOTRIAL = id(7);
await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users(id uuid primary key, email text, created_at timestamptz not null default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);   // Supabase's defaults: new tables and functions are granted to the browser roles
const run = async (f) => { try { await db.exec(fs.readFileSync(dir + f, 'utf8')); return true; } catch (e) { fails++; console.log('FAIL: ' + f + ': ' + e.message); return false; } };
for (const f of ['001_vault_schema.sql', '002_waitlist.sql', '003_waitlist_count_fn.sql', '004_user_pins.sql', '005_vision_usage.sql', '006_vault_history.sql', '008_auth_rate_limit.sql', '009_waitlist_optin.sql', '010_vision_monthly.sql', '011_paid_gateway.sql', '015_plan_tier.sql', '016_free_access.sql', '017_qr_trial.sql']) await run(f);
const q = async (s, p) => (await db.query(s, p)).rows;
const as = async (role, sql, params) => {
  await db.exec(`set role ${role}`);
  try { return { rows: await q(sql, params) }; } catch (e) { return { error: e.message }; } finally { await db.exec('reset role'); }
};
const NOW = '2026-12-25T12:00:00Z';
await db.exec(`insert into auth.users(id, email) values
  ('${A}','a@example.com'), ('${B}','Bee@Example.com'), ('${YOUNG}','young@example.com'), ('${OVER}','over@example.com'),
  ('${PLAN}','plan@example.com'), ('${LISTED}','listed@example.com'), ('${NOTRIAL}','notrial@example.com');
  insert into public.trial_campaigns(code, label) values ('TESTQR01', 'test');
  insert into public.qr_trials(user_id, campaign, started_at, ends_at) values
   ('${A}','TESTQR01','2026-12-02T14:05:00Z','2027-01-01T14:05:00Z'),
   ('${B}','TESTQR01','2026-12-02T09:00:00Z','2027-01-01T09:00:00Z'),
   ('${YOUNG}','TESTQR01','2026-12-04T10:00:00Z','2027-01-03T10:00:00Z'),
   ('${OVER}','TESTQR01','2026-11-25T12:00:00Z','2026-12-25T12:00:00Z'),
   ('${PLAN}','TESTQR01','2026-12-02T10:00:00Z','2027-01-01T10:00:00Z'),
   ('${LISTED}','TESTQR01','2026-12-02T10:00:00Z','2027-01-01T10:00:00Z');
  update public.profiles set is_pioneer = true where id = '${PLAN}';
  insert into public.free_access(email, until, reason) values ('listed@example.com', null, 'test');`);

// 1
ok(await run('019_trial_reminders.sql'), '1 migration 019 runs after 017');
ok(await run('019_trial_reminders.sql'), '1 the migration can be run twice');
ok((await q('select count(*)::int n from public.trial_reminders'))[0].n === 0 && (await q('select count(*)::int n from public.trial_reminder_optout'))[0].n === 0, '1 it seeds nothing');

// 2
for (const role of ['anon', 'authenticated']) {
  for (const t of ['trial_reminders', 'trial_reminder_optout']) {
    const r = await as(role, `select * from public.${t}`); ok(!!r.error && /permission denied/i.test(r.error), `2 ${role} cannot read ${t} (${r.error || 'read'})`);
    const w = await as(role, `insert into public.${t}(user_id${t === 'trial_reminders' ? ", kind" : ''}) values ('${A}'${t === 'trial_reminders' ? ", 'day23'" : ''})`);
    ok(!!w.error, `2 ${role} cannot write ${t}`);
  }
  for (const f of [`trial_reminder_candidates('${NOW}')`, `trial_reminder_claim('${A}', 'day23')`, `trial_reminder_release('${A}', 'day23')`, `trial_reminder_stop('${A}')`]) {
    const r = await as(role, `select * from public.${f}`); ok(!!r.error && /permission denied/i.test(r.error), `2 ${role} cannot call ${f.split('(')[0]}`);
  }
}
ok((await q(`select relrowsecurity from pg_class where oid = 'public.trial_reminders'::regclass`))[0].relrowsecurity === true
  && (await q(`select relrowsecurity from pg_class where oid = 'public.trial_reminder_optout'::regclass`))[0].relrowsecurity === true, '2 row level security is on for both tables');
const defs = await q(`select proname, prosecdef, proconfig from pg_proc where proname like 'trial_reminder_%' and pronamespace = 'public'::regnamespace`);
ok(defs.length === 4 && defs.every((d) => d.prosecdef && JSON.stringify(d.proconfig).includes('search_path')), '2 four functions, all SECURITY DEFINER with a fixed search_path');

// 3
const claim = async (u, k) => { const r = await as('service_role', 'select public.trial_reminder_claim($1, $2) as ok', [u, k]); return r.error ? r.error : r.rows[0].ok; };
ok(await claim(A, 'day23') === true, '3 the first claim of day23 is granted');
ok(await claim(A, 'day23') === false, '3 the second claim of day23 is refused (once only)');
ok(await claim(A, 'day29') === true, '3 day29 is a separate email for the same person');
ok(await claim(B, 'day23') === true, '3 another person is separate');
const bad = await claim(A, 'day30'); ok(typeof bad === 'string' && /check|kind|violat/i.test(bad), '3 an unknown kind is refused (' + String(bad).slice(0, 60) + ')');
ok((await q('select count(*)::int n from public.trial_reminders'))[0].n === 3, '3 three rows recorded');
// 4
let r = await as('service_role', `select public.trial_reminder_release($1, 'day23')`, [B]);
ok(!r.error && await claim(B, 'day23') === true, '4 a released claim can be made again (a failed send is tried the next day)');
// 5
r = await as('service_role', 'select * from public.trial_reminder_candidates($1) order by user_id', [NOW]);
const by = Object.fromEntries((r.rows || []).map((x) => [x.user_id, x]));
ok(!r.error && Object.keys(by).sort().join() === [A, B, PLAN, LISTED].sort().join(), '5 listed: the running trials that are at least 22 days old (' + (r.error || Object.keys(by).length) + ')');
ok(by[A] && by[A].email === 'a@example.com' && new Date(by[A].started_at).toISOString() === '2026-12-02T14:05:00.000Z' && new Date(by[A].ends_at).toISOString() === '2027-01-01T14:05:00.000Z', '5 the address, started_at and ends_at come with the row');
ok(by[A] && by[A].sent.join() === 'day23,day29' && by[B].sent.join() === 'day23', '5 kinds already sent come with the row (' + JSON.stringify(by[A] && by[A].sent) + ')');
ok(by[PLAN].on_plan === true && by[A].on_plan === false, '5 an account on a plan is flagged on_plan');
ok(by[LISTED].free_listed === true && by[A].free_listed === false, '5 an address on the free-access list is flagged (case and spaces ignored)');
ok(!by[YOUNG] && !by[OVER] && !by[NOTRIAL], '5 not listed: a trial under 22 days old, one whose end has come (ends_at = now is over), an account with no trial');
await db.exec(`update public.free_access set until = '2026-12-25T11:59:59Z' where email = 'listed@example.com'`);
r = await as('service_role', 'select * from public.trial_reminder_candidates($1) where user_id = $2', [NOW, LISTED]);
ok(r.rows[0].free_listed === false, '5 a free-access row whose end has passed no longer counts');
// 6
r = await as('service_role', 'select public.trial_reminder_stop($1)', [A]); ok(!r.error, '6 stop records the opt-out');
r = await as('service_role', 'select public.trial_reminder_stop($1)', [A]); ok(!r.error, '6 stopping twice is safe');
ok((await q('select count(*)::int n from public.trial_reminder_optout where user_id = $1', [A]))[0].n === 1, '6 one opt-out row');
r = await as('service_role', 'select * from public.trial_reminder_candidates($1) where user_id = $2', [NOW, A]);
ok(r.rows[0].opted_out === true, '6 the candidate shows opted_out');
// 7
await db.exec(`delete from auth.users where id = '${A}'`);
ok((await q('select count(*)::int n from public.trial_reminders where user_id = $1', [A]))[0].n === 0 && (await q('select count(*)::int n from public.trial_reminder_optout where user_id = $1', [A]))[0].n === 0, '7 deleting the account deletes its reminder rows and its opt-out');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
