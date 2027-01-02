// Migration 023 on a real Postgres (pglite): the facts the renewal reminder needs (owner, 6 Dec 2026, "Build self-serve cancel now").
//   1  runs after 019, twice, seeds nothing   2  browser roles can read or call nothing   3  stripe_note_subscription upserts and ignores an older event
//   4  renewal_reminder_candidates: a trialing sub ending in 3 days and a yearly active sub renewing in 4 are listed with address, tier, billing, price
//      and the cancel flag; a sub 9 days out, an ended one, a canceled one and an unlinked one are not   5  account deletion is not blocked
// Run: node tests/test_023.mjs   (needs @electric-sql/pglite)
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
for (const f of ['001_vault_schema.sql', '002_waitlist.sql', '003_waitlist_count_fn.sql', '004_user_pins.sql', '005_vision_usage.sql', '006_vault_history.sql', '008_auth_rate_limit.sql', '009_waitlist_optin.sql', '010_vision_monthly.sql', '011_paid_gateway.sql', '015_plan_tier.sql', '016_free_access.sql', '017_qr_trial.sql', '019_trial_reminders.sql']) await run(f);
const q = async (s, p) => (await db.query(s, p)).rows;
const as = async (role, sql, params) => {
  await db.exec(`set role ${role}`);
  try { return { rows: await q(sql, params) }; } catch (e) { return { error: e.message }; } finally { await db.exec('reset role'); }
};

const NOW = '2026-12-28T09:00:00Z';
const U1 = id(1), U2 = id(2), U3 = id(3), U4 = id(4);
await db.exec(`insert into auth.users(id, email) values ('${U1}','a@example.com'), ('${U2}','b@example.com'), ('${U3}','c@example.com'), ('${U4}','d@example.com');`);
ok(await run('023_renewal_reminders.sql'), '1 migration 023 runs after 019');
ok(await run('023_renewal_reminders.sql'), '1 it can be run twice');
ok((await q('select count(*)::int n from public.subscription_billing'))[0].n === 0, '1 it seeds nothing');
for (const role of ['anon', 'authenticated']) {
  const r = await as(role, 'select * from public.subscription_billing'); ok(!!r.error && /permission denied/i.test(r.error), `2 ${role} cannot read subscription_billing`);
  const c = await as(role, `select * from public.renewal_reminder_candidates('${NOW}')`); ok(!!c.error && /permission denied/i.test(c.error), `2 ${role} cannot call candidates`);
  const n = await as(role, `select public.stripe_note_subscription('sub_x', null, 'active', false, null, null, 'year', 100, now())`); ok(!!n.error && /permission denied/i.test(n.error), `2 ${role} cannot write`);
}
const note = (sub, st, cancel, pe, te, bill, amt, created) => db.query('select public.stripe_note_subscription($1,$2,$3,$4,$5,$6,$7,$8,$9)', [sub, 'cus_' + sub, st, cancel, pe, te, bill, amt, created]);
await note('sub_trial', 'trialing', false, '2026-12-31T14:00:00Z', '2026-12-31T14:00:00Z', 'month', 399, '2026-12-01T14:00:00Z');
await note('sub_year', 'active', false, '2027-01-01T09:00:00Z', null, 'year', 4999, '2026-01-01T09:00:00Z');
await note('sub_far', 'active', false, '2027-01-06T09:00:00Z', null, 'year', 4999, '2026-01-06T09:00:00Z');
await note('sub_cancel', 'trialing', true, '2026-12-30T14:00:00Z', '2026-12-30T14:00:00Z', 'month', 399, '2026-12-01T14:00:00Z');
await note('sub_gone', 'canceled', false, '2026-12-30T14:00:00Z', null, 'month', 399, '2026-12-01T14:00:00Z');
await note('sub_unlinked', 'trialing', false, '2026-12-30T14:00:00Z', '2026-12-30T14:00:00Z', 'month', 399, '2026-12-01T14:00:00Z');
await db.exec(`update public.profiles set stripe_subscription_id = 'sub_trial', tier = 'vaulter' where id = '${U1}';
 update public.profiles set stripe_subscription_id = 'sub_year', tier = 'pioneer' where id = '${U2}';
 update public.profiles set stripe_subscription_id = 'sub_far' where id = '${U3}';
 update public.profiles set stripe_subscription_id = 'sub_cancel' where id = '${U4}';`);
const cand = await q(`select * from public.renewal_reminder_candidates('${NOW}')`);
ok(cand.length === 3 && cand.some((c) => c.user_id === U1 && c.status === 'trialing' && c.amount_pence === 399 && c.cancel_at_period_end === false && c.email === 'a@example.com'), '4 the trialing sub ending in 3 days is listed with address, price and flag');
ok(cand.some((c) => c.user_id === U2 && c.billing === 'year' && c.tier === 'pioneer' && c.amount_pence === 4999), '4 the yearly active sub renewing in 4 days is listed');
ok(cand.some((c) => c.user_id === U4 && c.cancel_at_period_end === true), '4 a cancelled-at-period-end sub is listed WITH its flag (the rule drops it)');
ok(!cand.some((c) => c.user_id === U3) && cand.length === 3, '4 a sub 9 days out, an ended one and an unlinked one are not listed');
await note('sub_trial', 'trialing', true, '2026-12-31T14:00:00Z', '2026-12-31T14:00:00Z', 'month', 399, '2026-12-20T10:00:00Z');
ok((await q(`select cancel_at_period_end c from public.subscription_billing where sub_id='sub_trial'`))[0].c === true, '3 a newer event updates the cancel flag');
await note('sub_trial', 'trialing', false, '2026-12-31T14:00:00Z', '2026-12-31T14:00:00Z', 'month', 399, '2026-12-10T10:00:00Z');
ok((await q(`select cancel_at_period_end c from public.subscription_billing where sub_id='sub_trial'`))[0].c === true, '3 an older event is ignored');
const cl = async (u, k) => (await q('select public.renewal_reminder_claim($1,$2) c', [u, k]))[0].c;
ok(await cl(U2, 'k1') === true && await cl(U2, 'k1') === false && await cl(U2, 'k2') === true, '3 claim is true once per (user, key)');
await db.query('select public.renewal_reminder_release($1,$2)', [U2, 'k1']);
ok(await cl(U2, 'k1') === true, '3 release lets a failed send be tried again');
ok((await q('select * from public.renewal_reminder_sent($1::uuid[])', [[U2]])).length === 2, '3 renewal_reminder_sent lists the keys');
const cb = await as('anon', `select public.renewal_reminder_claim('${U2}', 'x')`); ok(!!cb.error && /permission denied/i.test(cb.error), '2 anon cannot claim');
let del = true; try { await db.exec(`delete from auth.users where id = '${U1}'`); } catch (e) { del = false; console.log(e.message); }
ok(del, '5 deleting an account is not blocked by the new table');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
