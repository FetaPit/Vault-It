// Migration 018 on a real Postgres (pglite): drop Notion, build on our own database (owner, 29 Nov 2026: "drop notion completely, build on Vault-It's own
// Database, setting it up for max utility"; answers: onboarding answers stored in our own database "Yes, with notice"; the founder directory shows first name,
// archetype and level only, opt-in; owner figures from owner-only views). Stand-in accounts and example.com addresses only.
//   1  the migration runs after 017, twice, and seeds nothing; 016's and 017's answers are unchanged
//   2  member_answers: an account inserts, updates and reads ONLY its own row; a row for another account is refused; another account's row is invisible and
//      cannot be changed; no delete; anon has nothing; bad values (an unknown goal, a 121 character job) are refused; a partial upsert keeps the other answers
//   3  member_directory + vi_directory(): the function returns only opted-in rows and only first_name, archetype, level; the table itself shows an account only
//      its own row; opting out (delete, or opted_in false) removes the card; a name with < or > is refused; anon can neither read nor call
//   4  owner_views.*: anon and authenticated cannot see the schema or read any view (permission denied); the database owner reads exact figures
//   5  deleting an account deletes both of its rows (on delete cascade); the other accounts' rows stay
//   6  both functions' security (vi_directory: SECURITY DEFINER, fixed search_path; execute for authenticated only); row level security on; no grant to anon
// Hand-worked (the views). A, C, D, E, F sign up today, B 40 days ago.
//   trials: A CAMP1 today (active), B CAMP1 31 days ago (ended 1 day ago), C CAMP2 today (active)
//   paying (Stripe-synced): B Pioneer (paid today), D Lifetime (paid today); E is Pioneer set by hand (stripe_synced_at null): not a sale
//   daily_kpis today: signups 5 (A, C, D, E, F), trials 2 {CAMP1: 1, CAMP2: 1}, new_paying 2 (B, D), lifetime 1 (D);
//                     31 days ago: signups 0, trials 1 {CAMP1: 1}; 40 days ago: signups 1 (B)
//   funnel CAMP1: started 2, active 1, ended 1, converted 1, 50.0%; CAMP2: 1, 1, 0, 0, 0.0%; all: 3, 2, 1, 1, 33.3%
// Run: node tests/test_018.mjs   (needs @electric-sql/pglite)
import { PGlite } from '@electric-sql/pglite'; import fs from 'fs'; import { fileURLToPath } from 'url';
const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const db = new PGlite();
const id = (n) => `${n}${n}${n}${n}${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}`;
const A = id(1), B = id(2), C = id(3), D = id(4), E = id(5), F = id(6);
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
const as = async (uid, sql, params) => {   // uid null = anon; the sign-in is set as PostgREST does
  await db.exec(`set role ${uid ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${uid || ''}', false);`);
  try { return { rows: await q(sql, params) }; } catch (e) { return { error: e.message }; } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`); }
};
await db.exec(`insert into auth.users(id, email, created_at) values
  ('${A}','a@example.com', now()), ('${B}','b@example.com', now() - interval '40 days'), ('${C}','c@example.com', now()),
  ('${D}','d@example.com', now()), ('${E}','e@example.com', now()), ('${F}','f@example.com', now());`);
const none = async (sql) => (await q(sql))[0].n;
const upsertAnswers = (uid, cols) => as(uid, `insert into public.member_answers(user_id, ${Object.keys(cols).join(', ')}) values ($1, ${Object.keys(cols).map((_, i) => '$' + (i + 2)).join(', ')})
  on conflict (user_id) do update set ${Object.keys(cols).map((c) => c + ' = excluded.' + c).join(', ')} returning *`, [uid, ...Object.values(cols)]);   // the shape of PostgREST's merge-duplicates

// 1
const before = (await q(`select count(*)::int n from public.free_access`))[0].n;
ok(await run('018_own_db.sql'), '1 migration 018 runs after 017');
ok(await run('018_own_db.sql'), '1 the migration can be run twice');
ok(await none('select count(*)::int n from public.member_answers') === 0 && await none('select count(*)::int n from public.member_directory') === 0, '1 it seeds nothing');
ok(await none('select count(*)::int n from public.free_access') === before && await none('select count(*)::int n from public.trial_campaigns') === 0, '1 016 and 017 are untouched');

// 2 member_answers
let r = await upsertAnswers(A, { goal: 'deposit', source: 'welcome' });
ok(!r.error && r.rows[0].goal === 'deposit' && r.rows[0].source === 'welcome' && r.rows[0].job === null, '2 an account writes its own onboarding answer (' + (r.error || JSON.stringify(r.rows[0])) + ')');
r = await upsertAnswers(A, { job: 'Nurse', source: 'profile' });
ok(!r.error && r.rows[0].job === 'Nurse' && r.rows[0].goal === 'deposit' && r.rows[0].source === 'profile', '2 a second upsert (the Profile Form) adds the job and keeps the goal');
r = await upsertAnswers(A, { goal: 'debt', source: 'welcome' });
ok(!r.error && r.rows[0].goal === 'debt' && r.rows[0].job === 'Nurse', '2 changing the goal keeps the job');
r = await as(B, `insert into public.member_answers(user_id, goal, source) values ($1, 'savings', 'welcome')`, [A]);
ok(!!r.error && /row-level security/i.test(r.error), '2 B cannot write a row for A (' + (r.error || 'allowed') + ')');
await upsertAnswers(B, { goal: 'savings', source: 'welcome' });
r = await as(A, `select user_id from public.member_answers`);
ok(!r.error && r.rows.length === 1 && r.rows[0].user_id === A, '2 A sees only its own row (' + JSON.stringify(r.rows) + ')');
r = await as(A, `update public.member_answers set goal = 'wealth' where user_id = $1 returning user_id`, [B]);
ok(!r.error && r.rows.length === 0 && (await q(`select goal from public.member_answers where user_id = $1`, [B]))[0].goal === 'savings', '2 A cannot change B\'s row (0 rows, goal still savings)');
r = await as(A, `update public.member_answers set user_id = $1 where user_id = $2 returning user_id`, [B, A]);
ok(!!r.error || r.rows.length === 0, '2 A cannot hand its row to B');
r = await as(A, `delete from public.member_answers where user_id = $1`, [A]);
ok(!!r.error && /permission denied/i.test(r.error), '2 no delete for the browser (' + (r.error || 'allowed') + ')');
r = await as(null, `select * from public.member_answers`);
ok(!!r.error && /permission denied/i.test(r.error), '2 anon cannot read it');
r = await as(null, `insert into public.member_answers(user_id, goal) values ($1, 'debt')`, [C]);
ok(!!r.error && /permission denied/i.test(r.error), '2 anon cannot write it');
for (const [col, val, label] of [['goal', 'bogus', 'an unknown goal'], ['job', 'x'.repeat(121), 'a 121 character job'], ['source', 'elsewhere', 'an unknown source'], ['heard_from', 'y'.repeat(121), 'a 121 character heard_from']]) {
  r = await upsertAnswers(C, { [col]: val });
  ok(!!r.error && /check constraint/i.test(r.error), '2 ' + label + ' is refused (' + (r.error || 'allowed').slice(0, 60) + ')');
}
const t0 = (await q(`select updated_at from public.member_answers where user_id = $1`, [A]))[0].updated_at;
await db.exec(`update public.member_answers set updated_at = now() - interval '1 day' where user_id = '${A}'`);
await upsertAnswers(A, { goal: 'wealth', source: 'welcome' });
ok(new Date((await q(`select updated_at from public.member_answers where user_id = $1`, [A]))[0].updated_at) > new Date(Date.now() - 60000), '2 updated_at moves on every write (' + t0 + ')');

// 3 the directory
const dirRow = (uid, name, arch, lv, on) => as(uid, `insert into public.member_directory(user_id, first_name, archetype, level, opted_in) values ($1, $2, $3, $4, $5)
  on conflict (user_id) do update set first_name = excluded.first_name, archetype = excluded.archetype, level = excluded.level, opted_in = excluded.opted_in returning user_id`, [uid, name, arch, lv, on]);
r = await dirRow(A, 'Alex', 'The Squirrel', 3, true); ok(!r.error, '3 A opts in (' + (r.error || 'ok') + ')');
r = await dirRow(B, 'Bea', 'The Sniper', 5, false); ok(!r.error, '3 B has a row that is not opted in');
r = await dirRow(C, 'Cal', null, 1, true); ok(!r.error, '3 C opts in with no archetype');
r = await dirRow(D, 'Dee', 'The Investor', 5, true); ok(!r.error, '3 D opts in');
r = await as(F, `select * from public.vi_directory()`);
ok(!r.error && JSON.stringify(r.rows) === JSON.stringify([{ first_name: 'Dee', archetype: 'The Investor', level: 5 }, { first_name: 'Alex', archetype: 'The Squirrel', level: 3 }, { first_name: 'Cal', archetype: null, level: 1 }]),
  '3 another account sees the opted-in cards only, highest level first, three columns only (' + (r.error || JSON.stringify(r.rows)) + ')');
ok(!r.error && r.rows.every((x) => JSON.stringify(Object.keys(x)) === JSON.stringify(['first_name', 'archetype', 'level'])), '3 the function returns first_name, archetype and level and nothing else (no user_id, no email)');
r = await as(F, `select * from public.member_directory`);
ok(!r.error && r.rows.length === 0, '3 the table itself shows another account nothing (' + JSON.stringify(r.rows) + ')');
r = await as(A, `select user_id from public.member_directory`);
ok(!r.error && r.rows.length === 1 && r.rows[0].user_id === A, '3 an account reads only its own directory row');
r = await as(B, `insert into public.member_directory(user_id, first_name, opted_in) values ($1, 'Fake', true)`, [A]);
ok(!!r.error && /row-level security|duplicate key/i.test(r.error), '3 B cannot write A\'s row');
r = await as(B, `update public.member_directory set first_name = 'Hacked' where user_id = $1 returning user_id`, [A]);
ok(!r.error && r.rows.length === 0 && (await q(`select first_name from public.member_directory where user_id = $1`, [A]))[0].first_name === 'Alex', '3 B cannot change A\'s card');
r = await as(B, `delete from public.member_directory where user_id = $1 returning user_id`, [A]);
ok(!r.error && r.rows.length === 0 && await none(`select count(*)::int n from public.member_directory where user_id = '${A}'`) === 1, '3 B cannot remove A\'s card');
r = await as(A, `delete from public.member_directory where user_id = $1 returning user_id`, [A]);
ok(!r.error && r.rows.length === 1, '3 A removes its own card (opting out)');
r = await as(F, `select first_name from public.vi_directory()`);
ok(!r.error && r.rows.map((x) => x.first_name).join() === 'Dee,Cal', '3 the removed card is gone from the directory (' + JSON.stringify(r.rows) + ')');
await as(D, `update public.member_directory set opted_in = false where user_id = $1`, [D]);
r = await as(F, `select first_name from public.vi_directory()`);
ok(!r.error && r.rows.map((x) => x.first_name).join() === 'Cal', '3 opted_in false also hides a card (' + JSON.stringify(r.rows) + ')');
r = await as(null, `select * from public.vi_directory()`);
ok(!!r.error && /permission denied/i.test(r.error), '3 anon cannot call vi_directory');
r = await as(null, `select * from public.member_directory`);
ok(!!r.error && /permission denied/i.test(r.error), '3 anon cannot read the table');
for (const [name, arch, lv, label] of [['<b>x</b>', null, 1, 'a name with angle brackets'], ['', null, 1, 'an empty name'], ['n'.repeat(41), null, 1, 'a 41 character name'], ['Ok', 'a'.repeat(41), 1, 'a 41 character archetype'], ['Ok', null, 0, 'level 0'], ['Ok', null, 100, 'level 100']]) {
  r = await dirRow(E, name, arch, lv, true);
  ok(!!r.error && /check constraint/i.test(r.error), '3 ' + label + ' is refused');
}
ok(await none(`select count(*)::int n from public.member_directory where user_id = '${E}'`) === 0, '3 nothing was written by the refused attempts');

// 4 owner views
await db.exec(`insert into public.trial_campaigns(code, label) values ('CAMP1', 'One'), ('CAMP2', 'Two');
  insert into public.qr_trials(user_id, campaign, started_at, ends_at) values
    ('${A}', 'CAMP1', now(), now() + interval '30 days'),
    ('${B}', 'CAMP1', now() - interval '31 days', now() - interval '1 day'),
    ('${C}', 'CAMP2', now(), now() + interval '30 days');
  update public.profiles set is_pioneer = true, plan = 'yearly', tier = 'pioneer', billing = 'year', paid_at = now(), stripe_synced_at = now() where id = '${B}';
  update public.profiles set is_pioneer = true, is_founder = true, plan = 'founder', tier = 'founder', billing = 'once', paid_at = now(), stripe_synced_at = now() where id = '${D}';
  update public.profiles set is_pioneer = true, plan = 'yearly' where id = '${E}';
  insert into public.free_access(email, until, reason) values ('c@example.com', null, 'owner');`);
for (const v of ['signups', 'daily_kpis', 'funnel']) {
  for (const [who, uid] of [['anon', null], ['authenticated', A]]) {
    r = await as(uid, `select * from owner_views.${v}`);
    ok(!!r.error && /permission denied/i.test(r.error), '4 ' + who + ' cannot read owner_views.' + v + ' (' + (r.error || 'read') + ')');
    const p = (await q(`select has_table_privilege('${who}', 'owner_views.${v}', 'select') t, has_schema_privilege('${who}', 'owner_views', 'usage') s`))[0];
    ok(p.t === false && p.s === false, '4 ' + who + ' has no select on owner_views.' + v + ' and no usage on the schema');
  }
  const sr = (await q(`select has_table_privilege('service_role', 'owner_views.${v}', 'select') t`))[0];
  ok(sr.t === true, '4 service_role can read owner_views.' + v + ' (the private dashboard reads it with the server key)');
}
const sg = await q(`select * from owner_views.signups order by email`);
const byEmail = Object.fromEntries(sg.map((x) => [x.email, x]));
ok(sg.length === 6, '4 signups: one row per account (' + sg.length + ')');
ok(byEmail['a@example.com'].trial_campaign === 'CAMP1' && byEmail['a@example.com'].goal === 'wealth' && byEmail['a@example.com'].job === 'Nurse' && byEmail['a@example.com'].directory_opted_in === false, '4 signups: A has its trial campaign, goal, job, and is not in the directory (opted out)');
ok(byEmail['c@example.com'].free_access === true && byEmail['c@example.com'].directory_opted_in === true && byEmail['a@example.com'].free_access === false, '4 signups: free access yes/no and the directory opt-in');
ok(byEmail['b@example.com'].is_pioneer === true && byEmail['b@example.com'].stripe_synced_at !== null && byEmail['d@example.com'].is_founder === true && byEmail['f@example.com'].is_pioneer === false && byEmail['f@example.com'].trial_campaign === null, '4 signups: plan flags and Stripe record come from profiles; an account with no trial has null campaign');
const day = async (expr) => (await q(`select to_char((${expr}) at time zone 'Europe/London', 'YYYY-MM-DD') d`))[0].d;
const d0 = await day('now()'), d31 = await day(`now() - interval '31 days'`), d40 = await day(`now() - interval '40 days'`);
const k = await q(`select to_char(day, 'YYYY-MM-DD') d, signups, trials_started, trials_by_campaign, new_paying, lifetime from owner_views.daily_kpis order by day`);
const kd = Object.fromEntries(k.map((x) => [x.d, x]));
ok(k.length === 3, '4 daily_kpis: three days with activity (' + k.map((x) => x.d).join(' ') + ')');
ok(kd[d0] && kd[d0].signups === 5 && kd[d0].trials_started === 2 && JSON.stringify(kd[d0].trials_by_campaign) === JSON.stringify({ CAMP1: 1, CAMP2: 1 }) && kd[d0].new_paying === 2 && kd[d0].lifetime === 1, '4 daily_kpis today: signups 5, trials 2 by campaign, new paying 2 (the hand-set Pioneer E is not a sale), Lifetime 1 (' + JSON.stringify(kd[d0]) + ')');
ok(kd[d31] && kd[d31].signups === 0 && kd[d31].trials_started === 1 && JSON.stringify(kd[d31].trials_by_campaign) === JSON.stringify({ CAMP1: 1 }) && kd[d31].new_paying === 0, '4 daily_kpis 31 days ago: a trial started, no sign-ups (' + JSON.stringify(kd[d31]) + ')');
ok(kd[d40] && kd[d40].signups === 1 && kd[d40].trials_started === 0, '4 daily_kpis 40 days ago: one sign-up, no trial');
const fu = await q(`select campaign, trials_started, trials_active, trials_ended, converted_to_paid, conversion_pct::text pct from owner_views.funnel`);
ok(JSON.stringify(fu) === JSON.stringify([
  { campaign: 'CAMP1', trials_started: 2, trials_active: 1, trials_ended: 1, converted_to_paid: 1, pct: '50.0' },
  { campaign: 'CAMP2', trials_started: 1, trials_active: 1, trials_ended: 0, converted_to_paid: 0, pct: '0.0' },
  { campaign: 'all', trials_started: 3, trials_active: 2, trials_ended: 1, converted_to_paid: 1, pct: '33.3' }]), '4 funnel: CAMP1 2/1/1/1 50.0%, CAMP2 1/1/0/0 0.0%, all 3/2/1/1 33.3% (' + JSON.stringify(fu) + ')');

// 5 cascade
await upsertAnswers(F, { goal: 'debt', source: 'welcome' }); await dirRow(F, 'Fay', 'The Sniper', 2, true);
await db.exec(`delete from auth.users where id = '${F}'`);
ok(await none(`select count(*)::int n from public.member_answers where user_id = '${F}'`) === 0 && await none(`select count(*)::int n from public.member_directory where user_id = '${F}'`) === 0, '5 deleting the account deletes its answers and its card');
ok(await none(`select count(*)::int n from public.member_answers where user_id in ('${A}', '${B}')`) === 2, '5 the other accounts\' answers stay');

// 6 security
for (const t of ['member_answers', 'member_directory']) {
  ok((await q(`select relrowsecurity from pg_class where oid = 'public.${t}'::regclass`))[0].relrowsecurity === true, '6 row level security is on for ' + t);
  const g = await q(`select privilege_type from information_schema.role_table_grants where table_schema = 'public' and table_name = '${t}' and grantee = 'anon'`);
  ok(g.length === 0, '6 no table grant on ' + t + ' to anon');
}
const pd = (await q(`select pronargs, prosecdef, proconfig from pg_proc where proname = 'vi_directory'`));
ok(pd.length === 1 && pd[0].pronargs === 0 && pd[0].prosecdef === true && (pd[0].proconfig || []).some((c) => /^search_path=/.test(c)), '6 vi_directory: one function, no arguments, SECURITY DEFINER, fixed search_path');
const ex = (await q(`select has_function_privilege('anon', 'public.vi_directory()', 'execute') a, has_function_privilege('authenticated', 'public.vi_directory()', 'execute') u`))[0];
ok(ex.a === false && ex.u === true, '6 vi_directory execute: authenticated yes, anon no');
const tf = (await q(`select proconfig from pg_proc where proname = 'vi_touch_updated_at'`))[0];
ok((tf.proconfig || []).some((c) => /^search_path=/.test(c)), '6 the updated_at trigger function pins its search_path');
const bad = await q(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('vi_directory', 'vi_touch_updated_at') and p.proconfig is null`);
ok(bad.length === 0, '6 no function of this migration is left without a pinned search_path');

console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
