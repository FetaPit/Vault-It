// Deleting an account also cancels its plan at Stripe (owner, 2 Jan 2027). pin-auth 'delete' and stripe-webhook, run for real against the migrations on
// pglite and a fake Stripe (fetch); no network. The rule: cancel first, then delete. Nothing is erased while a charge could still be taken.
//   1  no plan and Lifetime: nothing to cancel, deletion works even without the Stripe key
//   2  a trial, a past due plan, two plans on two customers, a plan only Stripe's list knows, more than one page: every live plan is cancelled
//   3  already cancelled or expired: no second cancel. The same request twice, at once or after: one cancel at Stripe, no error
//   4  Stripe down, refusing, not finding the plan, or no key: {error:'billing'} 502 and NOTHING erased; pressing delete again finishes the job
//   5  wrong PIN, no session, old sign-in: Stripe is never called. Ids in the request are ignored. No e-mail search. No e-mail in the log
//   6  an erase step that fails after the cancel says how many plans were cancelled
//   7  webhook: a payment that lands for a deleted account is cancelled; a living account, or a plan another account holds, never is
// Hand-worked case: account with sub_a (trialing, cus_a) in its profile and sub_b (active, cus_b) in subscription_billing. Calls: GET sub_a, GET sub_b,
// list cus_a, list cus_b (sub_b again, once only), DELETE sub_a, DELETE sub_b. Answer {ok:true, cancelled:2}; the account and both rows are gone.
// Run: node tests/test_delete_cancels_plan.mjs   (needs @electric-sql/pglite and esbuild)
import { PGlite } from '@electric-sql/pglite'; import fs from 'fs'; import vm from 'vm'; import crypto from 'crypto'; import * as esbuild from 'esbuild'; import { fileURLToPath } from 'url';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };

// ── the real database ──
const db = new PGlite(), DIR = ROOT + 'supabase/migrations/';
await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create table auth.users(id uuid primary key, email text, created_at timestamptz not null default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
for (const f of fs.readdirSync(DIR).filter((x) => /\.sql$/.test(x) && !/^(007|013|014|021)_/.test(x)).sort()) await db.exec(fs.readFileSync(DIR + f, 'utf8'));
const q = async (s, p) => (await db.query(s, p)).rows;

// ── a stand-in supabase-js over it; `broken` names a step that answers an error ──
const broken = {}, touched = []; let lookups = 0;
const SCALAR = new Set(['stripe_apply', 'stripe_link_subscription', 'stripe_note_subscription', 'erase_user_data', 'pin_reset_attempts']);
const logins = {};   // token → { id, fresh }
const admin = {
  rpc: async (fn, a = {}) => {
    touched.push(fn); if (broken[fn]) return { data: null, error: broken[fn] };
    const k = Object.keys(a);
    try { const r = await q(`select * from public.${fn}(${k.map((x, i) => `${x} => $${i + 1}`).join(', ')})`, k.map((x) => a[x])); return { data: SCALAR.has(fn) ? (r[0]?.[fn] ?? null) : r, error: null }; }
    catch (e) { return { data: null, error: { code: e.code, message: e.message } }; }
  },
  from: (t) => ({ select: (cols) => ({ eq: (c, v) => {
    const run = async () => { if (broken[t]) return { data: null, error: broken[t] }; try { return { data: await q(`select ${cols} from public.${t} where ${c} = $1`, [v]), error: null }; } catch (e) { return { data: null, error: { code: e.code, message: e.message } }; } };
    return { maybeSingle: async () => { const r = await run(); return r.error ? r : { data: r.data[0] ?? null, error: null }; }, then: (y, n) => run().then(y, n) };
  } }) }),
  auth: {
    getUser: async (jwt) => { const l = logins[jwt], u = l && (await q('select id, email from auth.users where id = $1', [l.id]))[0];
      return u ? { data: { user: { ...u, last_sign_in_at: new Date(Date.now() - (l.fresh ? 0 : 2 * 3600e3)).toISOString() } }, error: null } : { data: { user: null }, error: { message: 'bad' } }; },
    admin: {
      deleteUser: async (id) => { touched.push('deleteUser'); if (broken.deleteUser) return { error: broken.deleteUser }; await q('delete from auth.users where id = $1', [id]); return { error: null }; },
      getUserById: async (id) => { lookups++; if (broken.getUserById) return { data: { user: null }, error: broken.getUserById };
        const u = (await q('select id, email from auth.users where id = $1', [id]))[0]; return u ? { data: { user: u }, error: null } : { data: { user: null }, error: { status: 404, code: 'user_not_found', message: 'User not found' } }; },
    },
  },
  storage: { from: () => ({ list: async (p) => { touched.push('files'); if (hooks.files) await hooks.files(); return broken.files ? { data: null, error: broken.files } : { data: [], error: null }; }, remove: async () => ({ data: [], error: null }) }) },
};
const hooks = {};

// ── a fake Stripe: cancelling something already cancelled answers 404, as the real one does ──
const KEY = 'rk_live_test'; const S = { subs: {}, calls: [], fail: null, unsafe: [] };
const answer = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
const missing = () => answer(404, { error: { type: 'invalid_request_error', code: 'resource_missing', message: 'No such subscription' } });
const fakeFetch = async (url, init = {}) => {
  const u = new URL(url), m = init.method ?? 'GET', id = decodeURIComponent(u.pathname.replace(/^\/v1\/subscriptions\/?/, ''));
  const call = m + ' ' + (id || 'list:' + u.searchParams.get('customer') + (u.searchParams.get('starting_after') ? '+' : '')); S.calls.push(call);
  if (u.origin !== 'https://api.stripe.com' || !u.pathname.startsWith('/v1/subscriptions') || !init.signal || /@|email/i.test(url + String(init.body ?? ''))) S.unsafe.push(call);
  await new Promise((r) => setTimeout(r, 1));
  const f = S.fail?.(call, id); if (f === 'down') throw new TypeError('fetch failed'); if (f) return f;
  if (new Headers(init.headers).get('authorization') !== 'Bearer ' + KEY) return answer(401, { error: { type: 'invalid_request_error' } });
  if (!id) {
    const all = Object.values(S.subs).filter((x) => x.customer === u.searchParams.get('customer') && (u.searchParams.get('status') === 'all' || x.status !== 'canceled'));
    const from = u.searchParams.get('starting_after') ? all.findIndex((x) => x.id === u.searchParams.get('starting_after')) + 1 : 0, n = +(u.searchParams.get('limit') ?? 10);
    return answer(200, { object: 'list', data: all.slice(from, from + n), has_more: from + n < all.length });
  }
  const x = S.subs[id]; if (!x) return missing();
  if (m === 'GET') return answer(200, x);
  if (m !== 'DELETE') { S.unsafe.push(call); return answer(400, {}); }
  if (x.status === 'canceled') return missing();
  x.status = 'canceled'; const late = S.after?.(id); if (late === 'down') throw new TypeError('connection reset');
  return answer(200, x);
};

// ── the two functions, bundled with what they import ──
const logs = []; const say = (...a) => logs.push(a.map(String).join(' '));
const load = async (file, env) => {
  let handler; const r = await esbuild.build({ entryPoints: [ROOT + file], bundle: true, write: false, format: 'cjs', platform: 'neutral', logLevel: 'silent',
    plugins: [{ name: 'u', setup(b) { b.onResolve({ filter: /^https:\/\// }, (a) => ({ path: a.path, namespace: 'url' })); b.onLoad({ filter: /.*/, namespace: 'url' }, () => ({ contents: 'export const createClient = () => globalThis.__admin', loader: 'js' })); } }] });
  const mod = { exports: {} };
  const ctx = { module: mod, exports: mod.exports, console: { log: say, warn: say, error: say }, URL, URLSearchParams, Response, Request, Headers, TextEncoder, Uint8Array, ArrayBuffer, crypto: crypto.webcrypto, Date, setTimeout, clearTimeout, AbortSignal, fetch: fakeFetch, __admin: admin,
    Deno: { env: { get: (k) => ({ SUPABASE_URL: 'http://x', SUPABASE_SERVICE_ROLE_KEY: 'svc', ...env })[k] }, serve: (h) => { handler = h; } } };
  ctx.globalThis = ctx; vm.runInNewContext(r.outputFiles[0].text, ctx); return handler;
};
const SECRET = 'whsec_test', PIN = 'supabase/functions/pin-auth/index.ts', HOOK = 'supabase/functions/stripe-webhook/index.ts';
const pinKey = await load(PIN, { STRIPE_CANCEL_KEY: KEY }), pinNoKey = await load(PIN, {});
const hookKey = await load(HOOK, { STRIPE_WEBHOOK_SECRET: SECRET, STRIPE_CANCEL_KEY: KEY }), hookNoKey = await load(HOOK, { STRIPE_WEBHOOK_SECRET: SECRET });

let n = 0;
const del = async (who, body = {}, h = pinKey) => { const r = await h(new Request('http://x/pin-auth', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.1.' + (n >> 8) + '.' + (n++ & 255), ...(who ? { authorization: 'Bearer ' + (who.jwt ?? who) } : {}) }, body: JSON.stringify({ action: 'delete', ...body }) })); return { s: r.status, b: await r.json() }; };
const person = async (o = {}) => { const i = ++n, id = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, jwt = 'jwt-' + i; logins[jwt] = { id, fresh: o.fresh !== false };
  await q('insert into auth.users(id, email) values ($1, $2)', [id, `p${i}@example.com`]);
  await q(`insert into public.vault_data(user_id, key, value) values ($1, 'vi_data', '{"a":1}')`, [id]);
  if (o.sub || o.cus) await q('update public.profiles set stripe_subscription_id = $2, stripe_customer_id = $3 where id = $1', [id, o.sub ?? null, o.cus ?? null]);
  for (const [sub, cus] of o.billing ?? []) await q('select public.stripe_link_subscription($1, $2, $3)', [sub, cus, id]);
  return { id, jwt, email: `p${i}@example.com` }; };
const stripe = (...rows) => { S.subs = {}; for (const [id, customer, status] of rows) S.subs[id] = { id, customer, status }; fresh(); };
const fresh = () => { S.calls = []; S.fail = null; S.after = null; touched.length = 0; logs.length = 0; };
const gone = async (p) => !(await q('select 1 from auth.users where id = $1', [p.id])).length && !(await q('select 1 from public.profiles where id = $1', [p.id])).length;
const whole = async (p) => (await q('select 1 from auth.users where id = $1', [p.id])).length === 1 && (await q('select 1 from public.vault_data where user_id = $1', [p.id])).length === 1 && !touched.some((t) => ['files', 'erase_user_data', 'deleteUser'].includes(t));
const dels = () => S.calls.filter((c) => c.startsWith('DELETE')).sort().join();
const st = (id) => S.subs[id].status;
let p, r;

// 1  nothing to cancel
stripe(); p = await person(); r = await del(p, {}, pinNoKey);
ok(r.s === 200 && r.b.ok === true && r.b.cancelled === 0 && !S.calls.length && await gone(p), '1 no plan: deleted without the key, Stripe never called, cancelled 0');
stripe(); p = await person({ cus: 'cus_life' }); r = await del(p);
ok(r.s === 200 && r.b.cancelled === 0 && S.calls.join() === 'GET list:cus_life' && await gone(p), '1 Lifetime (a customer, no subscription): deleted, nothing cancelled');

// 2  every live plan
stripe(['sub_a', 'cus_a', 'trialing'], ['sub_b', 'cus_b', 'active'], ['sub_other', 'cus_other', 'active']);
p = await person({ sub: 'sub_a', cus: 'cus_a', billing: [['sub_a', 'cus_a'], ['sub_b', 'cus_b']] }); r = await del(p);
ok(r.s === 200 && r.b.ok === true && r.b.cancelled === 2 && dels() === 'DELETE sub_a,DELETE sub_b' && await gone(p), '2 two plans on two customers: both cancelled once, then deleted (the hand-worked case)');
ok(st('sub_other') === 'active', "2 somebody else's plan is untouched");
ok(!(await q('select 1 from public.subscription_billing where user_id = $1 or sub_id in ($2, $3)', [p.id, 'sub_a', 'sub_b'])).length, '2 and the billing rows are gone');
for (const s of ['trialing', 'past_due', 'unpaid', 'incomplete', 'paused']) {
  stripe(['sub_1', 'cus_1', s]); p = await person({ sub: 'sub_1', cus: 'cus_1' }); r = await del(p);
  ok(r.b.ok === true && r.b.cancelled === 1 && st('sub_1') === 'canceled' && await gone(p), `2 one ${s} plan: cancelled, then deleted`);
}
stripe(['sub_1', 'cus_1', 'canceled'], ['sub_2', 'cus_1', 'active']); p = await person({ sub: 'sub_1', cus: 'cus_1' }); r = await del(p);
ok(r.b.cancelled === 1 && dels() === 'DELETE sub_2', "2 a plan we never recorded, on the account's own customer, is found in Stripe's list and cancelled");
stripe(...Array.from({ length: 230 }, (_, i) => ['sub_' + i, 'cus_many', i === 229 ? 'active' : 'canceled'])); p = await person({ cus: 'cus_many' }); r = await del(p);
ok(r.b.cancelled === 1 && dels() === 'DELETE sub_229' && S.calls.filter((c) => c.startsWith('GET list')).length === 3, '2 a long history is read to the last page');
for (const code of ['42P01', 'PGRST205']) {
  stripe(['sub_1', 'cus_1', 'active']); p = await person({ sub: 'sub_1', cus: 'cus_1' }); broken.subscription_billing = { code, message: 'no table' }; r = await del(p); delete broken.subscription_billing;
  ok(r.b.ok === true && r.b.cancelled === 1 && await gone(p), `2 before migration 023 (${code}) the profile's plan is still cancelled`);
}
// someone pays on another device while the delete is running: the webhook records the plan after the first look
stripe(); p = await person(); hooks.files = async () => { hooks.files = null; S.subs.sub_late = { id: 'sub_late', customer: 'cus_late', status: 'trialing' }; await q(`update public.profiles set stripe_subscription_id = 'sub_late', stripe_customer_id = 'cus_late' where id = $1`, [p.id]); };
r = await del(p); ok(r.b.ok === true && r.b.cancelled === 1 && st('sub_late') === 'canceled' && await gone(p), '2 a plan recorded while the delete is running is cancelled too');

// 3  already ended, twice, at once
for (const s of ['canceled', 'incomplete_expired']) { stripe(['sub_1', 'cus_1', s]); p = await person({ sub: 'sub_1', cus: 'cus_1' }); r = await del(p); ok(r.b.ok === true && r.b.cancelled === 0 && !dels() && await gone(p), `3 a plan that is ${s} already: no cancel sent, deleted`); }
stripe(['sub_1', 'cus_1', 'active']); p = await person({ sub: 'sub_1', cus: 'cus_1' });
const two = await Promise.all([del(p), del(p)]);
ok(two.every((x) => x.s === 200 && x.b.ok === true) && st('sub_1') === 'canceled' && await gone(p), '3 two requests at once: both answer ok, the plan is cancelled, the account is gone: ' + JSON.stringify(two.map((x) => x.b)));
r = await del(p); ok(r.s === 401, '3 a third request: the account no longer exists');
stripe(['sub_1', 'cus_1', 'active']); p = await person({ sub: 'sub_1', cus: 'cus_1' }); S.after = () => 'down'; r = await del(p);
ok(r.b.ok === true && r.b.cancelled === 1 && await gone(p), '3 the cancel worked but its answer was lost: checked again, accepted');

// 4  fail closed
const J = (s, code) => () => answer(s, { error: { type: 'x', code, message: 'no access for someone@example.com' } });
for (const [name, fail] of [['Stripe is down', () => 'down'], ['Stripe says 401', J(401)], ['Stripe says 403', J(403)], ['Stripe says 500', J(500)], ['Stripe says 429', J(429, 'rate_limit')], ['Stripe cannot find the plan (wrong account key)', J(404, 'resource_missing')],
  ['only the list fails', (c) => c.startsWith('GET list') && J(500)()], ['only the cancel is refused', (c) => c.startsWith('DELETE') && J(403)()], ['an answer that is not JSON', () => new Response('<html>', { status: 200 })], ['a 200 that is not a subscription', () => answer(200, {})]]) {
  stripe(['sub_1', 'cus_1', 'active']); p = await person({ sub: 'sub_1', cus: 'cus_1' }); S.fail = fail; r = await del(p);
  const kept = await whole(p), log = logs.join('\n');
  ok(r.s === 502 && r.b.error === 'billing' && !r.b.ok && kept && st('sub_1') === 'active', `4 ${name}: billing, nothing erased (${r.s} ${JSON.stringify(r.b)})`);
  ok(log && !/@|rk_live/.test(log), `4 ${name}: logged, with no e-mail and no key`);
  S.fail = null; r = await del(p); ok(r.b.ok === true && r.b.cancelled === 1 && await gone(p), `4 ${name}: pressing delete again finishes`);
}
stripe(['sub_1', 'cus_1', 'active']); p = await person({ sub: 'sub_1', cus: 'cus_1' }); r = await del(p, {}, pinNoKey);
ok(r.s === 502 && r.b.error === 'billing' && !S.calls.length && await whole(p), '4 no key and a plan: billing, nothing erased, Stripe not called');
stripe(); p = await person({ cus: 'cus_life' }); r = await del(p, {}, pinNoKey); ok(r.b.error === 'billing' && await whole(p), '4 no key and only a customer: billing too (it could hold a plan we do not know)');
for (const t of ['profiles', 'subscription_billing']) { stripe(['sub_1', 'cus_1', 'active']); p = await person({ sub: 'sub_1', cus: 'cus_1' }); broken[t] = { code: '57014', message: 'timeout' }; r = await del(p); delete broken[t]; ok(r.s === 502 && r.b.error === 'billing' && await whole(p) && !dels(), `4 ${t} cannot be read: billing, nothing cancelled, nothing erased`); }
stripe(['sub_a', 'cus_a', 'active'], ['sub_b', 'cus_b', 'active']); p = await person({ sub: 'sub_a', cus: 'cus_a', billing: [['sub_b', 'cus_b']] }); S.fail = (c) => c === 'DELETE sub_b' && J(500)(); r = await del(p);
ok(r.s === 502 && r.b.error === 'billing' && r.b.cancelled === 1 && st('sub_a') === 'canceled' && st('sub_b') === 'active' && await whole(p), '4 one of two cancels fails: nothing erased, the answer says one plan was cancelled');
S.fail = null; r = await del(p); ok(r.b.ok === true && r.b.cancelled === 1 && st('sub_b') === 'canceled' && await gone(p), '4 and the retry cancels the other and deletes');

// 5  who is asking, and with what
stripe(['sub_1', 'cus_1', 'active'], ['sub_v', 'cus_v', 'active']); p = await person({ sub: 'sub_1', cus: 'cus_1', fresh: false });
r = await del(null); ok(r.s === 401 && !S.calls.length, '5 no session: Stripe never called');
r = await del('jwt-bogus'); ok(r.s === 401 && !S.calls.length, '5 a bad token: Stripe never called');
r = await del(p); ok(r.s === 403 && r.b.error === 'recent_login' && !S.calls.length && await whole(p), '5 an old sign-in and no PIN: Stripe never called');
await q(`insert into public.user_pins(user_id, email, pin_hash, salt, iterations) values ($1, $2, $3, $4, 1000)`, [p.id, p.email, 'a'.repeat(64), 'b'.repeat(32)]);
r = await del(p, { pin: '000000' }); ok(r.s === 401 && r.b.error === 'invalid' && !S.calls.length && await whole(p) && st('sub_1') === 'active', '5 a wrong PIN: Stripe never called, plan still running');
await q('delete from public.user_pins where user_id = $1', [p.id]); logins[p.jwt].fresh = true; fresh();
r = await del(p, { stripe_subscription_id: 'sub_v', subscription: 'sub_v', customer: 'cus_v', stripe_customer_id: 'cus_v', email: 'victim@example.com', user_id: 'x' });
ok(r.b.ok === true && r.b.cancelled === 1 && st('sub_v') === 'active' && !S.calls.some((c) => /_v/.test(c)), '5 ids in the request are ignored: only the plan of the signed-in account is cancelled');
stripe(['sub_1', 'cus_work', 'active']); S.subs.sub_1.customer_email = 'work@example.com'; p = await person({ billing: [['sub_1', 'cus_work']] }); r = await del(p);
ok(r.b.ok === true && r.b.cancelled === 1 && await gone(p), '5 a plan paid with a different e-mail is found by account, not by address');

// 6  an erase step fails after the cancel
for (const [step, error, status] of [['files', 'server', 500], ['erase_user_data', 'server', 500], ['deleteUser', 'partial', 500]]) {
  stripe(['sub_1', 'cus_1', 'active']); p = await person({ sub: 'sub_1', cus: 'cus_1' }); broken[step] = { message: 'down' }; r = await del(p); delete broken[step];
  ok(r.s === status && r.b.error === error && r.b.cancelled === 1 && st('sub_1') === 'canceled', `6 ${step} fails after the cancel: ${error}, cancelled 1`);
  r = await del(p); ok(r.b.ok === true && r.b.cancelled === 0 && await gone(p), `6 ${step}: pressing delete again finishes, with nothing left to cancel`);
}

// 7  webhook: a payment for an account that no longer exists
let e = 0; const NOW = () => Math.floor(Date.now() / 1000);
const event = (type, object) => JSON.stringify({ id: 'evt_' + (++e), type, livemode: true, created: NOW(), data: { object } });
const post = async (body, h = hookKey) => { const ts = NOW(), sig = crypto.createHmac('sha256', SECRET).update(ts + '.' + body).digest('hex'); const x = await h(new Request('http://x', { method: 'POST', body, headers: { 'stripe-signature': `t=${ts},v1=${sig}` } })); return { s: x.status, b: await x.json() }; };
const paid = (ref, sub, cus, o = {}) => event(o.type ?? 'checkout.session.completed', { mode: 'subscription', payment_status: 'no_payment_required', client_reference_id: ref, customer: cus, subscription: sub, customer_details: { email: o.email ?? 'late@example.com' }, metadata: { tier: 'vaulter', interval: 'month' } });
const ghost = async () => { const g = await person(); await del(g); return g; };
let g = await ghost(), b;
for (const type of ['checkout.session.completed', 'checkout.session.async_payment_succeeded']) { stripe(['sub_g', 'cus_g', 'trialing']); r = await post(paid(g.id, 'sub_g', 'cus_g', { type })); ok(r.s === 200 && dels() === 'DELETE sub_g' && st('sub_g') === 'canceled', `7 ${type} for a deleted account: the new plan is cancelled`); }
ok(!/@/.test(logs.join('\n')) && logs.length > 0, '7 logged without an e-mail');
stripe(['sub_g', 'cus_g', 'trialing']); S.fail = () => 'down'; b = paid(g.id, 'sub_g', 'cus_g'); r = await post(b); ok(r.s === 500 && st('sub_g') === 'trialing', '7 Stripe does not answer: 500, so the event comes again');
S.fail = null; r = await post(b); ok(r.s === 200 && r.b.result === 'duplicate' && st('sub_g') === 'canceled', '7 the second delivery ("duplicate") cancels it');
fresh(); r = await post(b); ok(r.s === 200 && !dels(), '7 a third delivery: already cancelled, 200');
stripe(['sub_g', 'cus_g', 'trialing']); broken.getUserById = { status: 500, message: 'auth down' }; b = paid(g.id, 'sub_g', 'cus_g'); r = await post(b); ok(r.s === 500 && !S.calls.length, '7 the account cannot be looked up: 500, nothing cancelled');
broken.getUserById = { status: 404, message: 'page not found' }; r = await post(b); ok(r.s === 500 && !S.calls.length, '7 a 404 that is not "user not found" is not taken as a deleted account'); delete broken.getUserById;
broken.stripe_events = { code: '57014', message: 'timeout' }; r = await post(b); ok(r.s === 500 && !S.calls.length, '7 a second delivery whose first result cannot be read: 500, nothing cancelled'); delete broken.stripe_events;
r = await post(b); ok(r.s === 200 && st('sub_g') === 'canceled', '7 and then it is cancelled');
stripe(['sub_g', 'cus_g', 'trialing']); r = await post(paid(g.id, 'sub_g', 'cus_g'), hookNoKey); ok(r.s === 200 && !S.calls.length && /sub_g/.test(logs.join('\n')), '7 without the key: 200, and the plan is named in the log');
// a living account
stripe(['sub_l', 'cus_l', 'trialing']); p = await person(); b = paid(p.id, 'sub_l', 'cus_l'); r = await post(b); const r2 = await post(b);
ok(r.b.result === 'applied' && r2.b.result === 'duplicate' && st('sub_l') === 'trialing' && !S.calls.length, '7 a living account: applied, sent twice, never cancelled');
stripe(['sub_np', 'cus_np', 'trialing']); p = await person(); await q('delete from public.profiles where id = $1', [p.id]); r = await post(paid(p.id, 'sub_np', 'cus_np'));
ok(r.s === 200 && r.b.result === 'no_user' && !S.calls.length, '7 no profile row but the login exists: not cancelled');
// deleted, signed up again with the same address, paid through the old link: the plan belongs to the new account, also when the event comes twice
stripe(['sub_n', 'cus_n', 'active']); p = await person(); b = paid(g.id, 'sub_n', 'cus_n', { email: p.email }); broken.stripe_link_subscription = { code: '57014', message: 'timeout' }; r = await post(b); delete broken.stripe_link_subscription;
const r3 = await post(b); ok(r.s === 500 && r3.s === 200 && r3.b.result === 'duplicate' && st('sub_n') === 'active' && !dels(), "7 a plan given to another living account by its address is never cancelled, even on a second delivery");
stripe(['sub_x', 'cus_x', 'active']); lookups = 0; r = await post(paid(null, 'sub_x', 'cus_x')); ok(r.s === 200 && r.b.result === 'no_user' && !lookups && !S.calls.length, '7 a payment with no account in it is left for a person to match');
r = await post(event('checkout.session.completed', { mode: 'payment', payment_status: 'paid', client_reference_id: g.id, customer: 'cus_x', subscription: null, metadata: { tier: 'founder' } })); ok(r.s === 200 && !S.calls.length, '7 a one-off payment has no plan to cancel');
// the whole story: pay, delete before the webhook lands, then it lands
stripe(['sub_r', 'cus_r', 'trialing']); p = await person(); r = await del(p); const early = r.b.cancelled; await post(paid(p.id, 'sub_r', 'cus_r')); ok(early === 0 && st('sub_r') === 'canceled', '7 paid, deleted, then the event lands: nothing is left running');
ok(!S.unsafe.length, '5 every Stripe call goes to api.stripe.com/v1/subscriptions, has a time limit and carries no e-mail: ' + S.unsafe.join());

console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
