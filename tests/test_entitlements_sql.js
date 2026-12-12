// Google Play Billing, step 2: migration 022 (entitlements) on a real Postgres (pglite). Owner, 11 Dec 2026: "building both, actually. I want
// both because then it will lower the friction for people who want to subscribe initially." Stripe on the web stays exactly as it is; Play rows
// are added beside it; one account either way. Owner decisions checked here: one trial per account counted from launch (backfill from
// qr_trials only); no founder product on Play; web subscribers keep their plan.
//   1  022 runs after 001..021, twice, and seeds nothing but the trial ledger backfill from qr_trials
//   2  GOLDEN: Stripe-only accounts answer exactly as today. stripe_apply, profiles_paid_guard and vi_free_access are byte-for-byte the same
//      function after 022; no profile row changes; vi_access_for gives has_access = is_pioneer or is_founder, the profile's tier, billing,
//      paid_until and pro_kept, for every Stripe shape (Vaulter month with pro_kept, Pioneer year, founder, hand-set, cancelled, never paid);
//      the free-access list and an in-date QR trial answer as vi_free_access does
//   3  each Play state: trial / active / grace / cancelled-with-time-left open; on_hold, refunded and cancelled-and-over do not
//   4  idempotent: the same messageId twice is applied once ('duplicate')
//   5  stale: an event older than the row's synced_at changes nothing ('stale'); a refund is final ('refunded_final')
//   6  one purchase token, two accounts: the second is refused ('token_other_account') and the first keeps it
//   7  double subscription: a Play purchase on an account with a live Stripe plan is applied and flagged conflict; best tier wins
//      (founder > pioneer > vaulter), pro_kept only from Stripe
//   8  the trial ledger: a Play trial phase is recorded; a ledger row (Play or backfilled QR) blocks a QR claim ('already'); a granted QR claim
//      writes the ledger; on_plan counts a live Play plan in vi_start_qr_trial and trial_reminder_candidates
//   8b trial products (owner, 11 Dec 2026): a Play free trial only for an account with no trial_ledger row; a second trial, or a trial after a
//      QR trial, is refused only when the purchase is in a free-trial phase (a paying resubscriber is kept) ('trial_ineligible') and writes nothing; the same purchase again is not refused; plain products are unaffected;
//      vi_trial_eligible() answers true or false for the caller only
//   9  browser roles cannot read entitlements, play_events or trial_ledger, cannot call play_apply, vi_access_for or play_account_for_tag (which
//      finds the account for a hashed purchase tag, lowercase hex SHA-256 of the lower-case user id, owner 11 Dec 2026); vi_access() answers for
//      the caller only; anon cannot call it
//  10  erase_user_data (from 012, its latest definition) still erases everything it did, unlinks play_events and removes entitlements and ledger
// Stand-in addresses only (example.com), stand-in purchase tokens.
// Run: node tests/test_entitlements_sql.js   (needs @electric-sql/pglite)
const fs = require('fs'); const path = require('path');
const dir = path.join(require('./lib/vi').ROOT, 'supabase/migrations/');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
const { PGlite } = await import('@electric-sql/pglite');
const db = new PGlite();
const id = (n) => `${n}${n}${n}${n}${n}${n}${n}${n}-${n}${n}${n}${n}-4${n}${n}${n}-8${n}${n}${n}-${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}${n}`;
await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users(id uuid primary key, email text, created_at timestamptz not null default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role; grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);   // Supabase's defaults
const run = async (f) => { try { await db.exec(fs.readFileSync(dir + f, 'utf8')); return true; } catch (e) { fails++; console.log('FAIL: ' + f + ': ' + e.message); return false; } };
const before = fs.readdirSync(dir).filter((f) => /^0(0[0-9]|1[0-9]|2[01])_.*\.sql$/.test(f) && !/^007_|^013_|^014_|^021_/.test(f)).sort();
for (const f of before) await run(f);
const q = async (s, p) => (await db.query(s, p)).rows;
const as = async (role, sql, params, uid) => {
  await db.exec(`set role ${role}`); if (uid) await db.exec(`set request.jwt.claim.sub = '${uid}'`);
  try { return { rows: await q(sql, params) }; } catch (e) { return { error: e.message }; } finally { await db.exec(`reset role; reset request.jwt.claim.sub`); }
};
const svc = (sql, params) => as('service_role', sql, params);

// accounts
const VM = id(1), PY = id(2), FO = id(3), HAND = id(4), CANC = id(5), NEVER = id(6), LIST = id(7), QR = id(8);   // Stripe-only + list + QR
const PL = id(9), PL2 = id('a'), DBL = id('b'), LED = id('c'), FRESH = id('d'), ERASE = id('e'), DBLF = id('f');
const FUT = '2030-01-01T00:00:00.000Z', PAST = '2020-01-01T00:00:00.000Z';
await db.exec(`insert into auth.users(id, email) values ('${VM}','vm@example.com'),('${PY}','py@example.com'),('${FO}','fo@example.com'),
  ('${HAND}','hand@example.com'),('${CANC}','canc@example.com'),('${NEVER}','never@example.com'),('${LIST}','list@example.com'),('${QR}','qr@example.com'),
  ('${PL}','pl@example.com'),('${PL2}','pl2@example.com'),('${DBL}','dbl@example.com'),('${LED}','led@example.com'),('${ERASE}','erase@example.com'),('${DBLF}','dblf@example.com');
  insert into public.trial_campaigns(code, label) values ('TESTQR01', 'test');
  insert into public.qr_trials(user_id, campaign, started_at, ends_at) values ('${QR}','TESTQR01', now() - interval '3 days', now() + interval '27 days'),
    ('${LED}','TESTQR01', '2026-11-01T00:00:00Z', '2026-12-01T00:00:00Z');
  insert into public.free_access(email, until, reason) values ('list@example.com', null, 'test');`);
// Stripe shapes, written the way stripe_apply writes them
const sa = (ev, u, plan, status, until, tier, billing, sub) => svc(`select public.stripe_apply($1, now(), 'checkout', $2, null, 'cus_' || $1, $3, $4, $5, $6, $7, $8) r`, [ev, u, sub || 'sub_' + ev, plan, status, until, tier, billing]);
await sa('e1', VM, null, 'active', FUT, 'vaulter', 'month'); await db.exec(`update public.profiles set pro_kept = true where id = '${VM}'`);
await sa('e2', PY, null, 'active', FUT, 'pioneer', 'year');
await sa('e3', FO, null, 'active', null, 'founder', 'once');
await db.exec(`update public.profiles set is_pioneer = true where id = '${HAND}'`);   // set by hand (no Stripe record)
await sa('e5', CANC, null, 'active', FUT, 'pioneer', 'month');
await svc(`select public.stripe_apply('e5b', now() + interval '1 second', 'subscription', $1, null, 'cus_e5', 'sub_e5', null, 'canceled', $2)`, [CANC, PAST]);
await sa('e9', DBL, null, 'active', FUT, 'vaulter', 'year');
await sa('e10', DBLF, null, 'active', null, 'founder', 'once');
const fdef = async (n) => (await q(`select string_agg(pg_get_functiondef(p.oid), '|' order by p.oid) d from pg_proc p where p.proname = $1 and p.pronamespace = 'public'::regnamespace`, [n]))[0].d;
const golden = { stripe_apply: await fdef('stripe_apply'), profiles_paid_guard: await fdef('profiles_paid_guard'), vi_free_access: await fdef('vi_free_access') };
const profSnap = JSON.stringify(await q(`select * from public.profiles order by id`));
const freeBefore = {}; for (const u of [VM, PY, FO, HAND, CANC, NEVER, LIST, QR]) freeBefore[u] = (await as('authenticated', 'select free, until, kind from public.vi_free_access()', [], u)).rows;

// 1
const has022 = fs.existsSync(dir + '022_entitlements.sql');
ok(has022, '1 supabase/migrations/022_entitlements.sql exists');
if (!has022) { console.log('FAILURES ' + fails); process.exit(1); }
ok(await run('022_entitlements.sql'), '1 022 runs after 021');
ok(await run('022_entitlements.sql'), '1 022 can be run twice');
ok((await q('select count(*)::int n from public.entitlements'))[0].n === 0 && (await q('select count(*)::int n from public.play_events'))[0].n === 0, '1 seeds no entitlements and no events');
const led = await q('select user_id, source, consumed_at from public.trial_ledger order by user_id');
ok(led.length === 2 && led.every((r) => r.source === 'qr') && led.some((r) => r.user_id === LED && new Date(r.consumed_at).toISOString() === '2026-11-01T00:00:00.000Z'), '1 ledger backfilled from qr_trials.started_at only (' + led.length + ' rows)');
const head = fs.readFileSync(dir + '022_entitlements.sql', 'utf8').split('\n').slice(0, 3).join(' ');
ok(/^-- Vault-It:/.test(head) && /Safe to run twice/.test(fs.readFileSync(dir + '022_entitlements.sql', 'utf8')), '1 header comment in the house style');
ok(!/—/.test(fs.readFileSync(dir + '022_entitlements.sql', 'utf8')), '1 no em dashes');

// 2 golden
for (const k of Object.keys(golden)) ok(await fdef(k) === golden[k], `2 ${k} is unchanged by 022`);
ok(JSON.stringify(await q(`select * from public.profiles order by id`)) === profSnap, '2 no profile row changes');
for (const u of Object.keys(freeBefore)) ok(JSON.stringify((await as('authenticated', 'select free, until, kind from public.vi_free_access()', [], u)).rows) === JSON.stringify(freeBefore[u]), '2 vi_free_access answers as before for ' + u.slice(0, 4));
const acc = async (u) => { const r = await svc('select * from public.vi_access_for($1)', [u]); if (r.error) return { error: r.error }; const x = r.rows[0]; return { ...x, until: x.until ? new Date(x.until).toISOString() : null }; };
const today = async (u) => {   // what the app does today: the profile (sync.js viPaidApply) and vi_free_access (016/017)
  const p = (await q('select * from public.profiles where id = $1', [u]))[0];
  return { paid: !!(p.is_pioneer || p.is_founder), tier: p.tier, billing: p.billing, until: p.paid_until ? new Date(p.paid_until).toISOString() : null, pro_kept: p.pro_kept };
};
for (const [u, name] of [[VM, 'Vaulter month, pro_kept'], [PY, 'Pioneer year'], [FO, 'founder'], [HAND, 'hand-set'], [CANC, 'cancelled'], [NEVER, 'never paid']]) {
  const a = await acc(u), t = await today(u);
  ok(!a.error && a.has_access === t.paid && (t.paid ? a.source === 'stripe' && a.tier === t.tier && a.billing === t.billing && a.until === t.until && a.pro_kept === t.pro_kept && a.state === 'active'
    : a.source === null && a.tier === null && a.pro_kept === false), `2 golden Stripe ${name}: ${JSON.stringify(a)} vs ${JSON.stringify(t)}`);
}
let a = await acc(LIST); ok(a.has_access && a.source === 'list' && a.until === null && a.tier === null, '2 free-access list answers as before (source list)');
a = await acc(QR); ok(a.has_access && a.source === 'qr' && a.state === 'trial' && a.until === new Date(freeBefore[QR][0].until).toISOString(), '2 in-date QR trial answers as before (source qr)');

// play_apply(message_id, event_time, user, token, product, base_plan, tier, billing, state, period_end, grace_until)
let n = 0;
const pa = async (o) => { const r = await svc(`select public.play_apply($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) r`,
  [o.msg || 'm' + (++n), o.at || new Date(Date.now() + n * 1000).toISOString(), o.user === undefined ? PL : o.user, o.token || 'tok-pl', o.product || 'vaulter_month', o.base || 'month', o.tier || 'vaulter', o.billing || 'month', o.state, o.end === undefined ? FUT : o.end, o.grace || null]);
  return r.error ? 'ERR ' + r.error : r.rows[0].r; };
// 3
const cases = [['trial', FUT, true], ['active', FUT, true], ['grace', FUT, true], ['cancelled', FUT, true], ['on_hold', FUT, false], ['refunded', FUT, false], ['cancelled', PAST, false]];
for (const [st, end, want] of cases) {
  const r = await pa({ state: st, end, grace: st === 'grace' ? FUT : null, token: st === 'refunded' ? 'tok-pl-ref' : undefined });   // a refund is final, so it has its own purchase
  a = await acc(PL);
  ok(r === 'applied' && a.has_access === want && (!want || (a.source === 'play' && a.tier === 'vaulter' && a.billing === 'month' && a.state === st)), `3 Play ${st}${end === PAST ? ' (over)' : ''}: ${r}, access ${a.has_access}`);
}
ok(await pa({ state: 'paused', end: FUT }) !== 'applied', '3 a state we do not store is refused');
ok(await pa({ state: 'active', product: 'founder', tier: 'founder', billing: 'once' }) !== 'applied', '3 no founder on Play');
ok((await q('select count(*)::int n from public.entitlements'))[0].n === 2, '3 one row per purchase token');
// 4
await pa({ state: 'active' });
const msg = 'dup-1', at = new Date(Date.now() + 1e6).toISOString();
ok(await pa({ msg, at, state: 'on_hold' }) === 'applied', '4 first delivery applied');
await pa({ state: 'active', at: new Date(Date.now() + 2e6).toISOString() });
ok(await pa({ msg, at, state: 'on_hold' }) === 'duplicate', '4 the same messageId again is a duplicate');
ok((await acc(PL)).has_access === true, '4 the duplicate changed nothing');
// 5
ok(await pa({ msg: 'stale-1', state: 'refunded', at: '2026-01-01T00:00:00Z' }) === 'stale', '5 an older event is stale');
ok((await acc(PL)).has_access === true && (await q(`select result from public.play_events where message_id = 'stale-1'`))[0].result === 'stale', '5 nothing changed; the event is recorded as stale');
ok(await pa({ user: PL2, token: 'tok-ref', state: 'refunded' }) === 'applied' && await pa({ user: PL2, token: 'tok-ref', state: 'cancelled', end: FUT }) === 'refunded_final', '5 a refund is final: a later read cannot open the purchase again');
ok((await acc(PL2)).has_access === false && (await q(`select state from public.entitlements where provider_ref = 'tok-ref'`))[0].state === 'refunded', '5 the refunded row stays refunded and gives no access');
await db.exec(`delete from public.entitlements where provider_ref = 'tok-ref'`);
// 6
ok(await pa({ user: PL2, state: 'active' }) === 'token_other_account', '6 the same token for a second account is refused');
ok((await acc(PL2)).has_access === false && (await q(`select user_id from public.entitlements where provider_ref = 'tok-pl'`))[0].user_id === PL, '6 the first account keeps the token');
ok(await pa({ user: null, state: 'active', at: new Date(Date.now() + 3e6).toISOString() }) === 'applied', '6 a notification with no account finds it by token');
ok(await pa({ user: null, token: 'tok-unknown', state: 'active' }) === 'no_user', '6 an unknown token with no account is no_user');
// 7
ok(await pa({ user: DBL, token: 'tok-dbl', product: 'pioneer', tier: 'pioneer', state: 'active' }) === 'conflict', '7 Play on top of a live Stripe plan is applied and reported as conflict');
ok((await q(`select conflict from public.entitlements where provider_ref = 'tok-dbl'`))[0].conflict === true, '7 the row is flagged');
a = await acc(DBL); ok(a.has_access && a.tier === 'pioneer' && a.source === 'play' && a.pro_kept === false, '7 best tier wins: Play Pioneer over Stripe Vaulter, no pro_kept from Play');
await pa({ user: DBLF, token: 'tok-dblf', product: 'pioneer', tier: 'pioneer', state: 'active' });
a = await acc(DBLF); ok(a.tier === 'founder' && a.source === 'stripe', '7 a Stripe founder beats a Play Pioneer');
// 8
await db.exec(`insert into auth.users(id, email, created_at) values ('${FRESH}','fresh@example.com', now())`);
const claim = async (u) => { const r = await as('authenticated', `select * from public.vi_start_qr_trial('TESTQR01')`, [], u); return r.error ? 'ERR ' + r.error : r.rows[0].reason; };
ok(await pa({ user: FRESH, token: 'tok-fresh', state: 'trial' }) === 'applied' && (await q(`select source from public.trial_ledger where user_id = $1`, [FRESH]))[0]?.source === 'play', '8 a Play trial phase writes the ledger');
ok(await claim(FRESH) === 'on_plan', '8 a live Play plan is on_plan for the QR claim');
await pa({ user: FRESH, token: 'tok-fresh', state: 'cancelled', end: PAST });
ok(await claim(FRESH) === 'already', '8 the Play trial in the ledger blocks a later QR claim');
const NEW2 = id('0'); await db.exec(`insert into auth.users(id, email, created_at) values ('${NEW2}','new2@example.com', now())`);
ok(await claim(NEW2) === 'ok' && (await q(`select source from public.trial_ledger where user_id = $1`, [NEW2]))[0]?.source === 'qr', '8 a granted QR claim writes the ledger');
ok(await claim(NEW2) === 'already', '8 and is not granted twice');
await db.exec(`update public.qr_trials set started_at = now() - interval '25 days', ends_at = now() + interval '5 days' where user_id = '${QR}'`);
await pa({ user: QR, token: 'tok-qr', state: 'active' });
const cand = (await svc(`select user_id, on_plan from public.trial_reminder_candidates(now())`)).rows;
ok(cand.find((c) => c.user_id === QR)?.on_plan === true, '8 trial_reminder_candidates counts a live Play plan as on_plan');
// 8b trial products (owner, 11 Dec 2026): a Play free trial only for an account that has never had a trial
const TR1 = '0a0a0a0a-0000-4000-8000-00000000000a', TR2 = '0b0b0b0b-0000-4000-8000-00000000000b';
await db.exec(`insert into auth.users(id, email) values ('${TR1}','tr1@example.com'), ('${TR2}','tr2@example.com')`);
const elig = async (u) => { const r = await as('authenticated', 'select public.vi_trial_eligible() e', [], u); return r.error ? 'ERR ' + r.error : r.rows[0].e; };
ok(await elig(TR1) === true && await elig(LED) === false && await elig(FRESH) === false, '8b vi_trial_eligible: true only with no ledger row (a QR trial or a Play trial counts)');
const an2 = await as('anon', 'select public.vi_trial_eligible()'); ok(!!an2.error && /permission denied/i.test(an2.error), '8b anon cannot call vi_trial_eligible');
ok(await pa({ user: TR1, token: 'tok-tr1', product: 'vaulter_month_trial', state: 'trial' }) === 'applied' && (await q(`select source from public.trial_ledger where user_id = $1`, [TR1]))[0]?.source === 'play', '8b an eligible first trial is applied and the ledger set');
ok(await elig(TR1) === false, '8b and the account is no longer eligible');
ok(await pa({ user: TR1, token: 'tok-tr1', product: 'vaulter_month_trial', state: 'trial' }) === 'applied', '8b the same purchase again (re-verify) is not refused');
ok(await pa({ user: null, token: 'tok-tr1', product: 'vaulter_month_trial', state: 'active' }) === 'applied' && (await acc(TR1)).has_access === true, '8b the same purchase after the trial (renewal) is applied');
ok(await pa({ user: TR1, token: 'tok-tr1b', product: 'pioneer_month_trial', tier: 'pioneer', state: 'trial' }) === 'trial_ineligible', '8b a second trial purchase on the same account is refused');
ok(await pa({ user: LED, token: 'tok-led', product: 'vaulter_month_trial', state: 'trial' }) === 'trial_ineligible', '8b an account with a QR trial in the ledger is refused a Play trial');
ok((await q(`select count(*)::int n from public.entitlements where provider_ref in ('tok-tr1b', 'tok-led')`))[0].n === 0 && (await acc(LED)).has_access === false, '8b a refused trial writes nothing and gives no access');
ok((await q(`select result from public.play_events where result = 'trial_ineligible'`)).length === 2, '8b the refusals are recorded once each');
ok(await pa({ user: TR1, token: 'tok-tr1c', product: 'pioneer_month_trial', tier: 'pioneer', state: 'active' }) === 'applied' && (await q(`select count(*)::int n from public.entitlements where provider_ref = 'tok-tr1c'`))[0].n === 1,
  '8b owner 11 Dec: an already-trialled account buying a trial product with no free-trial phase (a paying resubscriber) is accepted');
ok(await pa({ user: LED, token: 'tok-led-paid', product: 'vaulter_month_trial', state: 'active' }) === 'applied', '8b the same for an account whose trial was a QR trial');
ok(await pa({ user: LED, token: 'tok-led-plain', state: 'active' }) === 'applied' && (await acc(LED)).has_access === true, '8b the same account can still buy a plain product');
ok(await pa({ user: TR2, token: 'tok-tr2', product: 'pioneer_month_trial', tier: 'pioneer', billing: 'year', state: 'active' }) === 'applied', '8b a trial product bought by an eligible account is applied');
// 9
for (const role of ['anon', 'authenticated']) {
  for (const t of ['entitlements', 'play_events', 'trial_ledger']) {
    const r = await as(role, `select * from public.${t}`, [], role === 'authenticated' ? PL : null); ok(!!r.error && /permission denied/i.test(r.error), `9 ${role} cannot read ${t}`);
  }
  const r1 = await as(role, `select public.play_apply('x', now(), null, 't', 'vaulter', 'month', 'vaulter', 'month', 'active', null, null)`, [], role === 'authenticated' ? PL : null);
  ok(!!r1.error && /permission denied/i.test(r1.error), `9 ${role} cannot call play_apply`);
  const r2 = await as(role, `select * from public.vi_access_for('${PL}')`, [], role === 'authenticated' ? PL2 : null);
  ok(!!r2.error && /permission denied/i.test(r2.error), `9 ${role} cannot call vi_access_for`);
}
const mine = await as('authenticated', 'select * from public.vi_access()', [], PL);
ok(!mine.error && mine.rows[0].has_access === true && mine.rows[0].source === 'play', '9 vi_access() answers for the caller (Play account)');
const other = await as('authenticated', 'select * from public.vi_access()', [], PL2);
ok(!other.error && other.rows[0].has_access === false, '9 vi_access() for another caller says nothing about the first');
const an = await as('anon', 'select * from public.vi_access()'); ok(!!an.error && /permission denied/i.test(an.error), '9 anon cannot call vi_access()');
for (const t of ['entitlements', 'play_events', 'trial_ledger']) ok((await q(`select relrowsecurity r from pg_class where oid = 'public.${t}'::regclass`))[0].r === true, `9 row level security on ${t}`);
ok((await q(`select count(*)::int n from pg_policies where tablename in ('entitlements','play_events','trial_ledger')`))[0].n === 0, '9 no policies on the new tables');
const tag = (u) => require('crypto').createHash('sha256').update(u.toLowerCase()).digest('hex');
let t1 = await svc('select public.play_account_for_tag($1) u', [tag(PL)]);
ok(!t1.error && t1.rows[0].u === PL, '9 play_account_for_tag finds the account from the hashed tag (' + (t1.error || '') + ')');
t1 = await svc('select public.play_account_for_tag($1) u', [tag(PL).toUpperCase()]); ok(!t1.error && t1.rows[0].u === null, '9 only the lowercase hex form is accepted');
for (const bad of [PL, 'junk', tag('77777777-0000-4000-8000-000000000000'), null]) { const r = await svc('select public.play_account_for_tag($1) u', [bad]); ok(!r.error && r.rows[0].u === null, '9 no account for ' + String(bad).slice(0, 12)); }
for (const role of ['anon', 'authenticated']) { const r = await as(role, 'select public.play_account_for_tag($1)', [tag(PL)], role === 'authenticated' ? PL : null); ok(!!r.error && /permission denied/i.test(r.error), `9 ${role} cannot call play_account_for_tag`); }
// 10
await pa({ user: ERASE, token: 'tok-erase', state: 'trial' });
await db.exec(`insert into public.vault_data(user_id, data_key, data_value) select '${ERASE}', 'x', '{}'::jsonb where exists (select 1 from information_schema.columns where table_name = 'vault_data' and column_name = 'data_key')`).catch(() => {});
const er = await svc(`select public.erase_user_data($1, 'erase@example.com')`, [ERASE]);
ok(!er.error, '10 erase_user_data runs (' + (er.error || 'ok') + ')');
ok((await q(`select count(*)::int n from public.entitlements where user_id = $1`, [ERASE]))[0].n === 0 && (await q(`select count(*)::int n from public.trial_ledger where user_id = $1`, [ERASE]))[0].n === 0, '10 entitlements and ledger removed');
ok((await q(`select count(*)::int n from public.play_events where user_id = $1`, [ERASE]))[0].n === 0 && (await q(`select count(*)::int n from public.play_events where result is not null`))[0].n > 0, '10 play_events unlinked, kept for replay protection');
ok((await q(`select count(*)::int n from public.profiles where id = $1`, [ERASE]))[0].n === 0, '10 the profile is still erased as before');
const edef = await fdef('erase_user_data'); ok(/tester_feedback/.test(edef) && /tester_events/.test(edef) && /stripe_events/.test(edef) && /user_pins/.test(edef), '10 built from the latest (012) definition');
console.log(fails ? 'FAILURES ' + fails : 'all passed');
process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL: crashed: ' + e.message); console.log('FAILURES 1'); process.exit(1); });
