// Money review of self-serve cancel and the renewal reminder (1 Jan 2027). Migration 023 on pglite, the rule, the email, the sender and the webhook.
//   1  two subscriptions on one account: both are reminded (the account is recorded from the checkout event, in either order)
//   2  a cancelled subscription is never reopened; two events in the same second keep the cancel flag
//   3  the plan is named from the subscription, not the profile (a Lifetime holder keeps a yearly plan until they cancel it)
//   4  quantity counts; with a discount the email says "up to"
//   5  a cancel date after the next charge does not stop the reminder
//   6  webhook: a failed note answers 500 so Stripe sends it again; a database without migration 023 still answers 200
//   7  sender: stops inside its time budget and says how many are left; one idempotency key per reminder
//   8  deleting an account removes its billing rows
// Run: node tests/test_cancel_money.mjs   (needs @electric-sql/pglite and esbuild)
import { PGlite } from '@electric-sql/pglite'; import fs from 'fs'; import vm from 'vm'; import crypto from 'crypto'; import * as esbuild from 'esbuild'; import { fileURLToPath } from 'url';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };

const db = new PGlite();
await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users(id uuid primary key, email text, created_at timestamptz not null default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
for (const f of ['001_vault_schema.sql', '002_waitlist.sql', '003_waitlist_count_fn.sql', '004_user_pins.sql', '005_vision_usage.sql', '006_vault_history.sql', '008_auth_rate_limit.sql', '009_waitlist_optin.sql', '010_vision_monthly.sql', '011_paid_gateway.sql', '015_plan_tier.sql', '016_free_access.sql', '017_qr_trial.sql', '019_trial_reminders.sql', '023_renewal_reminders.sql'])
  await db.exec(fs.readFileSync(ROOT + 'supabase/migrations/' + f, 'utf8'));
const q = async (s, p) => (await db.query(s, p)).rows;
const uid = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const U1 = uid(1), U2 = uid(2);
await db.exec(`insert into auth.users(id, email) values ('${U1}','a@example.com'), ('${U2}','b@example.com')`);
const NOW = '2026-12-28T09:00:00Z', END = '2026-12-31T14:00:00Z';
const note = (sub, o = {}) => q('select public.stripe_note_subscription($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
  [sub, 'cus_' + sub, o.st ?? 'trialing', o.cancel ?? false, o.pe ?? END, o.te ?? END, o.bill ?? 'month', o.amt ?? 399, o.created ?? '2026-12-01T14:00:00Z', o.tier ?? 'vaulter', o.disc ?? false]);
const link = (sub, u) => q('select public.stripe_link_subscription($1,$2,$3)', [sub, 'cus_' + sub, u]);
const cand = () => q(`select * from public.renewal_reminder_candidates('${NOW}')`);
const row = async (sub) => (await q('select * from public.subscription_billing where sub_id=$1', [sub]))[0];

// 1  two subscriptions: A linked before its note, B after; the profile only remembers B
await link('sub_a', U1); await note('sub_a');
await note('sub_b', { tier: 'pioneer', amt: 599 }); await link('sub_b', U1);
await db.exec(`update public.profiles set stripe_subscription_id='sub_b' where id='${U1}'`);
let c = await cand();
ok(c.filter((r) => r.user_id === U1).length === 2 && c.some((r) => r.sub_id === 'sub_a') && c.some((r) => r.sub_id === 'sub_b'), '1 both subscriptions are candidates, in either event order');
await link('sub_ghost', uid(9));
ok(!(await row('sub_ghost')), '1 a checkout for an account that does not exist records nothing and does not fail');

// 2  cancelled is final; same second keeps the cancel flag
await note('sub_a', { st: 'canceled', created: '2026-12-02T10:00:00Z' });
await note('sub_a', { st: 'active', created: '2026-12-02T10:00:00Z' });
ok((await row('sub_a')).status === 'canceled', '2 a late event in the same second does not reopen a cancelled subscription');
await note('sub_b', { cancel: true, created: '2026-12-03T10:00:00Z', tier: 'pioneer' });
await note('sub_b', { cancel: false, created: '2026-12-03T10:00:00Z', tier: 'pioneer' });
ok((await row('sub_b')).cancel_at_period_end === true, '2 two events in the same second keep cancel = true');
await note('sub_b', { cancel: false, created: '2026-12-04T10:00:00Z', tier: 'pioneer' });
ok((await row('sub_b')).cancel_at_period_end === false, '2 a later event can still undo a cancel');

// 3  named from the subscription
await db.exec(`update public.profiles set tier='founder' where id='${U1}'`);
c = await cand();
ok(c.find((r) => r.sub_id === 'sub_b')?.tier === 'pioneer', '3 the tier comes from the subscription, not a Lifetime profile');

// 8  erasure
await db.exec(`delete from auth.users where id='${U1}'`);
ok((await q('select count(*)::int n from public.subscription_billing where user_id is not null'))[0].n === 0 && !(await row('sub_a')), '8 deleting the account removes its billing rows');

const load = async (file, extra = {}) => {
  const r = await esbuild.build({ entryPoints: [ROOT + file], bundle: true, write: false, format: 'cjs', platform: 'neutral', logLevel: 'silent',
    plugins: [{ name: 'u', setup(b) { b.onResolve({ filter: /^https:\/\// }, (a) => ({ path: a.path, namespace: 'url' })); b.onLoad({ filter: /.*/, namespace: 'url' }, () => ({ contents: 'export const createClient = (...a) => globalThis.__createClient(...a)', loader: 'js' })); } }] });
  const mod = { exports: {} };
  const ctx = { module: mod, exports: mod.exports, console: { log() {}, warn() {}, error() {} }, URL, Response, Request, Headers, TextEncoder, crypto: crypto.webcrypto, Date, Intl, Math, JSON, Promise, Object, String, Number, Array, Map, Set, isNaN, AbortSignal, ...extra };
  ctx.globalThis = ctx; vm.runInNewContext(r.outputFiles[0].text, ctx); return mod.exports;
};

// 4  discount
const E = await load('supabase/functions/_shared/renewal-reminder-email.ts');
const H = await load('supabase/functions/renewal-reminders/index.ts', { Deno: { env: { get: () => '' }, serve() {} } });
const base = { user_id: U2, email: 'b@example.com', status: 'trialing', billing: 'month', tier: 'vaulter', cancel_at_period_end: false, charge_at: END, amount_pence: 399, sub_id: 'sub_x' };
const dbOf = (rows) => { const claims = new Set(); return { rpc: async (fn, a) => fn === 'renewal_reminder_candidates' ? { data: rows, error: null } : fn === 'renewal_reminder_sent' ? { data: [], error: null }
  : fn === 'renewal_reminder_claim' ? { data: claims.has(a.p_key) ? false : !!claims.add(a.p_key), error: null } : { data: null, error: null } }; };
const got = [];
await H.run({ db: dbOf([{ ...base, discounted: true }]), now: new Date(NOW), dry: false, send: async (m) => { got.push(m); return true; } });
ok(/charged up to £3\.99/.test(got[0]?.text ?? ''), '4 with a discount the email says "up to"');
ok(/the email you paid with/i.test(E.renderRenewalReminder({ kind: 'first_charge', planName: 'x', amount: '£1', chargeDate: '2027-01-01', portalUrl: 'https://x' }).text), '4 the email says to sign in with the email you paid with');

// 7  budget and idempotency
const many = Array.from({ length: 5 }, (_, i) => ({ ...base, sub_id: 'sub_' + i }));
let t = 0; const keys = [];
const r7 = await H.run({ db: dbOf(many), now: new Date(NOW), dry: false, clock: () => t, budgetMs: 25, send: async (m) => { t += 10; keys.push(m.key); return true; } });
ok(r7.sent === 3 && r7.left === 2, `7 stops inside the time budget and reports what is left (sent ${r7.sent}, left ${r7.left})`);
ok(new Set(keys).size === 3 && keys.every(Boolean), '7 each reminder has its own idempotency key, one per subscription');
const mail = fs.readFileSync(ROOT + 'supabase/functions/_shared/mail.ts', 'utf8');
ok(/Idempotency-Key/.test(mail) && /idempotencyKey: m\.key/.test(fs.readFileSync(ROOT + 'supabase/functions/renewal-reminders/index.ts', 'utf8')), '7 the key is passed to the mail provider');

// 5 + 6  webhook
const SECRET = 'whsec_test', calls = []; let noteError = null, handler;
await load('supabase/functions/stripe-webhook/index.ts', {
  Deno: { env: { get: (k) => ({ SUPABASE_URL: 'http://x', SUPABASE_SERVICE_ROLE_KEY: 'svc', STRIPE_WEBHOOK_SECRET: SECRET }[k]) }, serve: (f) => { handler = f; } },
  __createClient: () => ({ rpc: async (fn, a) => { calls.push([fn, a]); return fn === 'stripe_apply' ? { data: 'applied', error: null } : { data: null, error: noteError }; } }),
});
let n = 0;
const post = async (type, object) => {
  const body = JSON.stringify({ id: 'evt_' + (++n), type, livemode: true, created: Math.floor(Date.now() / 1000), data: { object } });
  const ts = Math.floor(Date.now() / 1000), sig = crypto.createHmac('sha256', SECRET).update(ts + '.' + body).digest('hex');
  calls.length = 0;
  return handler(new Request('http://x', { method: 'POST', body, headers: { 'stripe-signature': `t=${ts},v1=${sig}` } }));
};
const DAY = 86400, now = Math.floor(Date.now() / 1000);
const sub = (o = {}) => ({ id: 'sub_w', customer: 'cus_w', status: 'trialing', trial_end: now + 30 * DAY, cancel_at_period_end: false,
  items: { data: [{ quantity: 2, current_period_end: now + 30 * DAY, price: { id: 'price_1UbPbt9mgKf6HntyB1fL72qQ', unit_amount: 399, recurring: { interval: 'month' } } }] }, ...o });
const noted = () => calls.find(([f]) => f === 'stripe_note_subscription')?.[1] ?? {};
await post('customer.subscription.updated', sub({ cancel_at: now + 200 * DAY }));
ok(noted().p_cancel === false, '5 a cancel date after the next charge does not stop the reminder');
ok(noted().p_amount === 798 && noted().p_tier === 'vaulter' && noted().p_discounted === false, '4 the note carries price times quantity and the tier');
await post('customer.subscription.updated', sub({ cancel_at: now + 30 * DAY, discounts: ['di_1'] }));
ok(noted().p_cancel === true && noted().p_discounted === true, '5 a cancel date on the next charge counts; a discount is recorded');
await post('checkout.session.completed', { mode: 'subscription', payment_status: 'no_payment_required', client_reference_id: U2, customer: 'cus_w', subscription: 'sub_w', metadata: { tier: 'vaulter', interval: 'month' } });
ok(calls.some(([f, a]) => f === 'stripe_link_subscription' && a.p_sub === 'sub_w' && a.p_user === U2), '1 the checkout event records the account for the subscription');
noteError = { code: '57014', message: 'timeout' };
ok((await post('customer.subscription.updated', sub())).status === 500, '6 a failed note answers 500 so Stripe retries');
noteError = { code: 'PGRST202', message: 'Could not find the function' };
ok((await post('customer.subscription.updated', sub())).status === 200, '6 without migration 023 the payment record still answers 200');

console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
