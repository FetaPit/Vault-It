// Migration 017 on a real Postgres (pglite): the QR-only free trial with no card (owner, 28 Nov 2026: "make sure that the trial QR code links
// to a updated onboarding to the app with obviously a blank profile for the user to fill in, and then they are only prompted to put in their
// credit card details at the end of the 30 days. But keeping the existing gated paywalled sign up process that's in place."; picked: only people
// who arrive by the QR get 30 days with no card, QR sign-ups tracked separately, day 31 the card wall with data kept, the beta price if the
// trial started before 22 Feb 2027). Stand-in codes and example.com addresses only: the live code is added by hand in production.
//   1  the migration runs after 016, twice, and seeds nothing; 016's answers (the free-access list) are unchanged
//   2  a new account with no plan and a live code gets the trial: ends_at = started_at + the campaign's days; uses goes up by one
//   3  refused: a wrong, inactive, expired, not yet started or full code; an account older than 24 hours; an account on a plan
//      (Pioneer or Lifetime); a second claim; no change to uses or to qr_trials on any refusal
//   4  the cap: max_uses 2 lets exactly two accounts in
//   5  vi_free_access answers the trial (free, until = ends_at, kind 'trial', trial_started_at) for the caller only; at ends_at exactly the
//      trial is over (free false), while trial_started_at is still given to its own account (the beta price honour)
//   6  the browser roles cannot read or change either table; anon cannot call either function; SECURITY DEFINER with a fixed search_path
//   7  the trial writes nothing to profiles (not paid in Stripe terms); deleting the account deletes its trial row; sign-ups count by campaign
// Hand-worked: a claim at T on a 30-day campaign gives ends_at = T + 30 days (in one transaction now() stands still, so T is exact);
// at ends_at = now() the answer is free = false (the same "ends at that moment" rule as migration 016).
// Run: node tests/test_017.mjs   (needs @electric-sql/pglite)
import { PGlite } from '@electric-sql/pglite'; import fs from 'fs'; import { fileURLToPath } from 'url';
const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const db = new PGlite();
const id = (n) => `${n}${n}${n}${n}${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}-${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}`;
const NEW1 = id(1), NEW2 = id(2), NEW3 = id(3), NEW4 = id(4), OLD = id(5), PAID = id(6), FOUNDER = id(7), LISTED = id(8), GONE = id(9);
await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users(id uuid primary key, email text, created_at timestamptz not null default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);   // Supabase's defaults: new tables and functions are granted to the browser roles
const run = async (f) => { try { await db.exec(fs.readFileSync(dir + f, 'utf8')); return true; } catch (e) { fails++; console.log('FAIL: ' + f + ': ' + e.message); return false; } };
for (const f of ['001_vault_schema.sql', '002_waitlist.sql', '003_waitlist_count_fn.sql', '004_user_pins.sql', '005_vision_usage.sql', '006_vault_history.sql', '008_auth_rate_limit.sql', '009_waitlist_optin.sql', '010_vision_monthly.sql', '011_paid_gateway.sql', '015_plan_tier.sql', '016_free_access.sql']) await run(f);
await db.exec(`insert into auth.users(id, email, created_at) values
  ('${NEW1}','new1@example.com', now() - interval '5 minutes'), ('${NEW2}','new2@example.com', now() - interval '23 hours'),
  ('${NEW3}','new3@example.com', now()), ('${NEW4}','new4@example.com', now()),
  ('${OLD}','old@example.com', now() - interval '25 hours'), ('${PAID}','paid@example.com', now()), ('${FOUNDER}','founder@example.com', now()),
  ('${LISTED}','listed@example.com', now()), ('${GONE}','gone@example.com', now());
  update public.profiles set is_pioneer = true, plan = 'yearly' where id = '${PAID}';
  update public.profiles set is_pioneer = true, is_founder = true, plan = 'founder' where id = '${FOUNDER}';
  insert into public.free_access(email, until, reason) values ('listed@example.com', null, 'owner');`);
const q = async (s, p) => (await db.query(s, p)).rows;
const as = async (uid, sql, params) => {
  await db.exec(`set role ${uid ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${uid || ''}', false);`);
  try { return { rows: await q(sql, params) }; } catch (e) { return { error: e.message }; } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`); }
};
const claim = async (uid, code) => { const r = await as(uid, 'select * from public.vi_start_qr_trial($1)', [code]); return r.error ? r : r.rows[0]; };   // the code as a parameter, as PostgREST sends it
const free = async (uid) => { const r = await as(uid, 'select * from public.vi_free_access()'); return r.error ? r : r.rows[0]; };
const uses = async (code) => (await q('select uses from public.trial_campaigns where code = $1', [code]))[0].uses;
const trials = async () => (await q('select count(*)::int n from public.qr_trials'))[0].n;
const iso = (d) => d ? new Date(d).toISOString() : null;

// 1
const before016 = await free(LISTED);
ok(await run('017_qr_trial.sql'), '1 migration 017 runs after 016');
ok(await run('017_qr_trial.sql'), '1 the migration can be run twice');
ok((await q('select count(*)::int n from public.trial_campaigns'))[0].n === 0 && await trials() === 0, '1 it seeds nothing (the live code is added by hand)');
let r = await free(LISTED);
ok(before016.free === true && r.free === true && r.until === null && r.kind === 'list', '1 016 kept: a listed address with no end date is free, until null, kind list (' + JSON.stringify(r) + ')');
r = await free(OLD);
ok(r.free === false && r.until === null && r.kind === null && r.trial_started_at === null, '1 016 kept: an address not on the list and with no trial is not free (' + JSON.stringify(r) + ')');

// the owner's SQL editor adds the campaigns (as the production step does)
await db.exec(`insert into public.trial_campaigns(code, label, starts, ends, max_uses, days, active) values
  ('TESTLIVE1', 'Print QR test', now() - interval '1 day', null, 2, 30, true),
  ('TESTOPEN1', 'Open-ended test', now() - interval '1 day', null, null, 30, true),
  ('TESTEXPIRED', 'Ended', now() - interval '10 days', now() - interval '1 day', null, 30, true),
  ('TESTOFF1', 'Switched off', now() - interval '1 day', null, null, 30, false),
  ('TESTFUTURE', 'Not yet', now() + interval '1 day', null, null, 30, true),
  ('TESTFULL1', 'Full', now() - interval '1 day', null, 1, 30, true);
  update public.trial_campaigns set uses = 1 where code = 'TESTFULL1';`);
let bad = 0; for (const s of [`insert into public.trial_campaigns(code) values ('bad code!')`, `insert into public.trial_campaigns(code) values ('ab')`, `insert into public.trial_campaigns(code, days) values ('TESTDAYS0', 0)`]) { try { await db.exec(s); } catch (e) { bad++; } }
ok(bad === 3, '1 a code with spaces or symbols, a too-short code and a zero-day campaign are refused (' + bad + '/3)');

// 2 the happy path
await db.exec('begin');
await db.exec(`set local role authenticated; select set_config('request.jwt.claim.sub', '${NEW1}', true);`);
const c1 = (await q(`select *, now() as t from public.vi_start_qr_trial('TESTLIVE1')`))[0];
await db.exec('commit');
ok(c1.ok === true && c1.reason === 'ok', '2 a new account with no plan and a live code gets the trial (' + JSON.stringify(c1) + ')');
ok(iso(c1.ends_at) === iso(new Date(c1.t).getTime() + 30 * 864e5), '2 ends_at = the moment of the claim + 30 days (' + iso(c1.ends_at) + ')');
const row1 = (await q('select * from public.qr_trials where user_id = $1', [NEW1]))[0];
ok(row1 && row1.campaign === 'TESTLIVE1' && iso(row1.started_at) === iso(c1.t) && iso(row1.ends_at) === iso(c1.ends_at), '2 the row records the campaign, the start (the hook for the day 23 and 29 emails) and the end');
ok(await uses('TESTLIVE1') === 1, '2 the campaign counts one use');
r = await free(NEW1);
ok(r.free === true && iso(r.until) === iso(c1.ends_at) && r.kind === 'trial' && iso(r.trial_started_at) === iso(c1.t), '2 vi_free_access answers the trial: free, until ends_at, kind trial, the start date (' + JSON.stringify(r) + ')');

// 3 refusals
const refuse = async (uid, code, want, label) => {
  const u0 = {}; for (const c of ['TESTLIVE1', 'TESTOPEN1', 'TESTEXPIRED', 'TESTOFF1', 'TESTFUTURE', 'TESTFULL1']) u0[c] = await uses(c);
  const n0 = await trials(); const x = await claim(uid, code);
  let same = true; for (const c of Object.keys(u0)) if (await uses(c) !== u0[c]) same = false;
  ok(x && x.ok === false && x.reason === want && x.ends_at === null, '3 ' + label + ': refused, reason ' + want + ' (' + JSON.stringify(x) + ')');
  ok(same && await trials() === n0, '3 ' + label + ': no use counted and no trial row written');
};
await refuse(NEW1, 'TESTOPEN1', 'already', 'a second claim, even with another live code');
await refuse(NEW2, 'NOSUCHCODE', 'code', 'a wrong code');
await refuse(NEW2, 'testlive1', 'code', 'the right code in the wrong case');
await refuse(NEW2, 'TESTEXPIRED', 'code', 'an expired campaign');
await refuse(NEW2, 'TESTOFF1', 'code', 'an inactive campaign');
await refuse(NEW2, 'TESTFUTURE', 'code', 'a campaign that has not started');
await refuse(NEW2, 'TESTFULL1', 'code', 'a campaign over its cap');
await refuse(NEW2, null, 'code', 'no code');
await refuse(NEW2, "x' or '1'='1", 'code', 'a code that is not a code');
await refuse(OLD, 'TESTOPEN1', 'not_new', 'an account 25 hours old');
await refuse(PAID, 'TESTOPEN1', 'on_plan', 'an account on Pioneer');
await refuse(FOUNDER, 'TESTOPEN1', 'on_plan', 'a Lifetime licence');
const ghost = await claim('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'TESTOPEN1');
ok(ghost && ghost.ok === false && ghost.reason === 'signin', '3 a sign-in with no account row is refused (' + JSON.stringify(ghost) + ')');
r = await claim(null, 'TESTOPEN1');
ok(r && r.error && /permission denied/i.test(r.error), '3 anon cannot call vi_start_qr_trial (' + (r.error || JSON.stringify(r)) + ')');
// an account 23 hours old is still new
const c2 = await claim(NEW2, 'TESTOPEN1');
ok(c2.ok === true && await uses('TESTOPEN1') === 1, '3 an account 23 hours old is still new: granted on the open-ended code');

// 4 the cap: TESTLIVE1 allows 2 (NEW1 took one)
const c3 = await claim(NEW3, 'TESTLIVE1'), c4 = await claim(NEW4, 'TESTLIVE1');
ok(c3.ok === true && c4.ok === false && c4.reason === 'code' && await uses('TESTLIVE1') === 2, '4 max_uses 2 lets exactly two accounts in (' + JSON.stringify([c3.ok, c4.reason]) + ')');
ok(JSON.stringify(await q(`select campaign, count(*)::int n from public.qr_trials group by campaign order by campaign`)) === JSON.stringify([{ campaign: 'TESTLIVE1', n: 2 }, { campaign: 'TESTOPEN1', n: 1 }]), '7 QR sign-ups count by campaign (tracked separately)');

// 5 the answer is about the caller only, and the end moment
r = await free(NEW4);
ok(r.free === false && r.until === null && r.kind === null && r.trial_started_at === null, '5 another account learns nothing about NEW1\'s trial (' + JSON.stringify(r) + ')');
await db.exec(`begin; update public.qr_trials set ends_at = now() + interval '1 second' where user_id = '${NEW1}';`);
await db.exec(`set local role authenticated; select set_config('request.jwt.claim.sub', '${NEW1}', true);`);
r = (await q('select * from public.vi_free_access()'))[0]; await db.exec('commit');
ok(r.free === true && r.kind === 'trial', '5 one second before ends_at: still free');
await db.exec(`begin; update public.qr_trials set ends_at = now() where user_id = '${NEW1}';`);
await db.exec(`set local role authenticated; select set_config('request.jwt.claim.sub', '${NEW1}', true);`);
r = (await q('select * from public.vi_free_access()'))[0]; await db.exec('commit');
ok(r.free === false && r.until === null && r.kind === null && iso(r.trial_started_at) === iso(c1.t), '5 at ends_at exactly the trial is over (free false); its own start date is still given, for the beta price (' + JSON.stringify(r) + ')');
const T31 = (await q(`update public.qr_trials set started_at = now() - interval '31 days', ends_at = now() - interval '1 day' where user_id = '${NEW1}' returning started_at`))[0].started_at;
r = await free(NEW1);
ok(r.free === false && r.until === null && iso(r.trial_started_at) === iso(T31), '5 day 31: not free (the card wall), the trial row and its start are kept (' + JSON.stringify(r) + ')');
ok((await claim(NEW1, 'TESTOPEN1')).reason === 'already', '5 an ended trial cannot be claimed again');
// a listed account with a trial: the list wins (no end date)
await db.exec(`insert into public.qr_trials(user_id, campaign, ends_at) values ('${LISTED}', 'TESTOPEN1', now() + interval '3 days')`);
r = await free(LISTED);
ok(r.free === true && r.until === null && r.kind === 'list', '5 an address on the free-access list keeps its answer (no end date) even with a trial (' + JSON.stringify(r) + ')');
await db.exec(`delete from public.qr_trials where user_id = '${LISTED}'`);

// 6 the browser roles
for (const role of [NEW4, null]) {
  const who = role ? 'a signed-in caller' : 'anon';
  for (const t of ['qr_trials', 'trial_campaigns']) {
    const sel = await as(role, 'select * from public.' + t);
    ok(!!sel.error || sel.rows.length === 0, '6 ' + who + ' cannot read ' + t + ' (' + (sel.error ? 'refused' : sel.rows.length + ' rows') + ')');
  }
  const ins = await as(role, `insert into public.qr_trials(user_id, campaign, ends_at) values ('${NEW4}', 'TESTOPEN1', now() + interval '300 days') returning user_id`);
  ok(!!ins.error, '6 ' + who + ' cannot write itself a trial');
  const upd = await as(role, `update public.qr_trials set ends_at = now() + interval '300 days' returning user_id`);
  ok(!!upd.error || upd.rows.length === 0, '6 ' + who + ' cannot lengthen a trial');
  const cam = await as(role, `update public.trial_campaigns set max_uses = null, active = true returning code`);
  ok(!!cam.error || cam.rows.length === 0, '6 ' + who + ' cannot change a campaign');
  const add = await as(role, `insert into public.trial_campaigns(code) values ('TESTMINE1') returning code`);
  ok(!!add.error, '6 ' + who + ' cannot add a campaign');
}
for (const t of ['qr_trials', 'trial_campaigns']) {
  ok((await q(`select relrowsecurity from pg_class where oid = 'public.${t}'::regclass`))[0].relrowsecurity === true, '6 row level security is on for ' + t);
  const g = await q(`select grantee, privilege_type from information_schema.role_table_grants where table_schema = 'public' and table_name = '${t}' and grantee in ('anon', 'authenticated')`);
  ok(g.length === 0, '6 no table grant on ' + t + ' to anon or authenticated (' + JSON.stringify(g) + ')');
}
r = await free(null);
ok(r && r.error && /permission denied/i.test(r.error), '6 anon still cannot call vi_free_access');
for (const [fn, sig, n] of [['vi_start_qr_trial', 'public.vi_start_qr_trial(text)', 1], ['vi_free_access', 'public.vi_free_access()', 0]]) {
  const p = await q(`select pronargs, prosecdef, proconfig from pg_proc where proname = '${fn}'`);
  ok(p.length === 1 && p[0].pronargs === n && p[0].prosecdef === true && (p[0].proconfig || []).some((c) => /^search_path=/.test(c)), '6 ' + fn + ': one function, ' + n + ' argument(s), SECURITY DEFINER with a fixed search_path');
  const ex = (await q(`select has_function_privilege('anon', '${sig}', 'execute') a, has_function_privilege('authenticated', '${sig}', 'execute') u`))[0];
  ok(ex.a === false && ex.u === true, '6 ' + fn + ' execute: authenticated yes, anon no');
}

// 7 profiles untouched; the account's deletion takes its trial row with it
const prof = (await q(`select is_pioneer, is_founder, plan, tier, paid_until, stripe_synced_at from public.profiles where id = $1`, [NEW1]))[0];
ok(prof.is_pioneer === false && prof.is_founder === false && prof.plan === null && prof.tier === null && prof.paid_until === null && prof.stripe_synced_at === null, '7 the trial writes nothing to profiles: not paid in Stripe terms (' + JSON.stringify(prof) + ')');
await claim(GONE, 'TESTOPEN1'); await db.exec(`delete from auth.users where id = '${GONE}'`);
ok((await q('select count(*)::int n from public.qr_trials where user_id = $1', [GONE]))[0].n === 0 && await uses('TESTOPEN1') === 2, '7 deleting the account deletes its trial row; the campaign still counts the sign-up');

console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
