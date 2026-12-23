// Google Play Billing, step 3: the three edge functions, with a stand-in Google and a stand-in Supabase (no network). Owner, 11 Dec 2026: "building
// both ... it will lower the friction for people who want to subscribe initially"; go for step 3 relayed by the planning session the same day
// (build and test locally only: no deploy, no secrets, no Supabase changes). The database side (play_apply, vi_access_for) is tested on a real
// Postgres in test_entitlements_sql.js; the mapper in test_play_state.js.
//   play-verify     the app hands over a purchase token after a Play purchase (signed-in user only):
//     V1 OPTIONS and CORS; only POST           V2 not configured -> 503            V3 no or bad sign-in -> 401        V4 bad body -> 400
//     V5 an active purchase: the service account signs an RS256 token (iss, scope, aud) and is exchanged once; the Google read goes to
//        applications/co.vaultit.app/purchases/subscriptionsv2/tokens/<token>; play_apply gets the caller, the token and the mapped facts; the
//        purchase is acknowledged (it was pending); the caller's vi_access_for comes back
//     V6 already acknowledged -> no acknowledgement; on_hold -> no acknowledgement; cancelled with paid time left -> acknowledged (only a state that
//        still gives access is acknowledged)
//     V7 a purchase made for another account -> 403, nothing written, nothing acknowledged; a purchase with no account tag -> 403 no_account_tag
//        (owner, 12 Dec 2026)
//     V8 the token belongs to another account (token_other_account) -> 409, not acknowledged (Google refunds an unacknowledged purchase after 3 days)
//     V8 a trial purchase on an account that has had a trial (trial_ineligible) -> 403 trial_used, not acknowledged
//     V9 pending -> 202, nothing written           V10 unknown product -> 422          V11 a licence-test purchase refused unless PLAY_ALLOW_TEST=1
//     V12 Google says no such purchase (404, 410) or a malformed token (400) -> 400; Google down -> 502; database error -> 500 and not acknowledged
//     V13 the Google access token is reused while it is valid
//   play-rtdn       Google's Real-time developer notifications through a Pub/Sub push:
//     R1 no secret set -> 503; wrong or missing ?token -> 401; only POST
//     R2 a test notification is answered 200 with no Google read         R3 another package -> 200, ignored
//     R4 a subscription notification: Google is read for the token, play_apply gets 'rtdn:<messageId>', the event time from eventTimeMillis and the
//        account Google holds; a pending acknowledgement is made
//     R5 a tag that is not one of our hashes (a plain user id, junk, a hash of no account) is passed as null (the token finds the account)
//   The purchase account tag (owner, 11 Dec 2026) is the lowercase hex SHA-256 of the lower-case Supabase user id; play-verify compares the
//   caller's hash (a plain-id tag is refused, V7) and play-rtdn asks the server which account a hash belongs to (play_account_for_tag, 022).
//     R6 REVOKED (12) -> refunded       R7 voided subscription (productType 1) -> refunded; a voided one-time product (2) -> ignored
//     R8 no_user, duplicate, stale, token_other_account, trial_ineligible and refunded_final are final (200: Pub/Sub must not retry)
//     R9 Google down or a database error -> 500 (Pub/Sub retries); Google no longer holds the token (410) or calls it malformed (400) -> 200, ignored
//     R10 a message that cannot be read (bad base64, bad JSON, no messageId) -> 200, ignored    R11 a one-time product notification -> ignored
//   play-reconcile  the daily re-read (code only: no schedule is set up). Catches a missed notification, for example an expiry:
//     C1 no secret set -> 503; wrong secret -> 401
//     C2 every Play row that is live or ended within 60 days is read again from Google and applied as 'reconcile:<day>:<token>' with no account
//        (the token finds it); a token Google no longer holds is skipped; one failed read does not stop the rest; a pending acknowledgement is made
// Run: node tests/test_play_server.js
const fs = require('fs'); const path = require('path'); const crypto = require('crypto'); const esbuild = require('esbuild');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = require('./lib/vi').ROOT;
const FN = (n) => path.join(ROOT, 'supabase/functions', n, 'index.ts');
for (const n of ['play-verify', 'play-rtdn', 'play-reconcile']) if (!fs.existsSync(FN(n))) { fails++; console.log('FAIL: supabase/functions/' + n + '/index.ts does not exist'); }
if (fails) { console.log('FAILURES ' + fails); process.exit(1); }

const UID = '11111111-1111-4111-8111-111111111111', OTHER = '22222222-2222-4222-8222-222222222222';
// the purchase account tag (owner, 11 Dec 2026): lowercase hex SHA-256 of the lower-case Supabase user id, never the plain id
const TAG = (u) => require('crypto').createHash('sha256').update(String(u).toLowerCase()).digest('hex');
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = JSON.stringify({ type: 'service_account', client_email: 'play-api@example.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' });
const BASE = { SUPABASE_URL: 'http://x', SUPABASE_SERVICE_ROLE_KEY: 'svc', PLAY_SERVICE_ACCOUNT_JSON: SA, PLAY_RTDN_SECRET: 'rtdn-test-secret', PLAY_RECONCILE_SECRET: 'rec-test-secret' };

// stand-in Google
const G = { subs: {}, acks: [], gets: [], tokenPosts: 0, jwtClaims: null, down: false };
const sub = (o = {}, li = {}) => ({ subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING', startTime: '2027-01-01T10:00:00Z',
  externalAccountIdentifiers: { obfuscatedExternalAccountId: TAG(UID) },
  lineItems: [Object.assign({ productId: 'vaulter_month', expiryTime: '2030-02-01T10:00:00.000Z', autoRenewingPlan: { autoRenewEnabled: true }, offerDetails: { basePlanId: 'monthly' } }, li)], ...o });
const b64u = (s) => Buffer.from(s, 'base64url').toString('utf8');
globalThis.fetch = async (url, init = {}) => {
  url = String(url); const method = (init.method || 'GET').toUpperCase();
  const res = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  if (url === 'https://oauth2.googleapis.com/token' && method === 'POST') {
    G.tokenPosts++;
    const form = new URLSearchParams(String(init.body)); const jwt = form.get('assertion') || '';
    const [h, p, s] = jwt.split('.');
    const good = form.get('grant_type') === 'urn:ietf:params:oauth:grant-type:jwt-bearer' && h && s
      && crypto.verify('RSA-SHA256', Buffer.from(h + '.' + p), publicKey, Buffer.from(s, 'base64url')) && JSON.parse(b64u(h)).alg === 'RS256';
    if (!good) return res(400, { error: 'invalid_grant' });
    G.jwtClaims = JSON.parse(b64u(p));
    return res(200, { access_token: 'at-1', expires_in: 3600, token_type: 'Bearer' });
  }
  const m = url.match(/^https:\/\/androidpublisher\.googleapis\.com\/androidpublisher\/v3\/applications\/([^/]+)\/purchases\/(subscriptionsv2\/tokens\/([^/:?]+)|subscriptions\/([^/]+)\/tokens\/([^/:?]+):acknowledge)$/);
  if (!m) throw new Error('unexpected fetch ' + method + ' ' + url);
  if ((init.headers || {}).Authorization !== 'Bearer at-1' && (init.headers || {}).authorization !== 'Bearer at-1') return res(401, { error: 'auth' });
  if (G.down) return res(500, { error: 'down' });
  if (m[3] && /^bad-/.test(decodeURIComponent(m[3]))) return res(400, { error: { code: 400, errors: [{ reason: 'invalidValue' }] } });
  if (m[3]) { G.gets.push({ pkg: m[1], token: decodeURIComponent(m[3]) }); const s = G.subs[decodeURIComponent(m[3])]; return s ? res(200, s) : res(410, { error: { code: 410 } }); }
  G.acks.push({ pkg: m[1], product: m[4], token: decodeURIComponent(m[5]), method }); return res(200, {});
};

// stand-in Supabase
const D = { calls: [], applyResult: 'applied', applyError: null, rows: [], filters: [] };
globalThis.__createClient = () => ({
  auth: { getUser: async (jwt) => jwt === 'good-jwt' ? { data: { user: { id: UID } }, error: null } : { data: { user: null }, error: { message: 'bad' } } },
  rpc: async (fn, a) => {
    D.calls.push([fn, a]);
    if (fn === 'play_apply') return D.applyError ? { data: null, error: { message: D.applyError } } : { data: typeof D.applyResult === 'function' ? D.applyResult(a) : D.applyResult, error: null };
    if (fn === 'play_account_for_tag') return { data: a.p_tag === TAG(UID) ? UID : (a.p_tag === TAG(OTHER) ? OTHER : null), error: null };
    if (fn === 'vi_access_for') return { data: [{ has_access: true, tier: 'vaulter', billing: 'month', source: 'play', state: 'active', until: '2030-02-01T10:00:00Z', pro_kept: false }], error: null };
    return { data: null, error: { message: 'unknown rpc ' + fn } };
  },
  from: (t) => { const q = { select() { return q; }, eq(...a) { D.filters.push(['eq', ...a]); return q; }, neq(...a) { D.filters.push(['neq', ...a]); return q; }, or(s) { D.filters.push(['or', s]); return q; }, limit() { return q; },
    then(r, j) { return Promise.resolve({ data: t === 'entitlements' ? D.rows : [], error: null }).then(r, j); } }; return q; },
});
const load = (name, env = {}) => {
  const code = esbuild.buildSync({ entryPoints: [FN(name)], bundle: true, format: 'cjs', platform: 'neutral', write: false, external: ['https://*', 'npm:*', 'jsr:*'], logLevel: 'silent' }).outputFiles[0].text;
  let h = null;
  globalThis.Deno = { env: { get: (k) => ({ ...BASE, ...env })[k] }, serve: (fn) => { h = fn; } };
  const m = { exports: {} };
  const req = (id) => /supabase-js/.test(id) ? { createClient: (...a) => globalThis.__createClient(...a) } : require(id);
  new Function('require', 'module', 'exports', code)(req, m, m.exports);
  if (!h) throw new Error(name + ' did not call Deno.serve');
  return async (method, url, { body, headers } = {}) => {
    const r = await h(new Request(url, { method, headers: headers || {}, body: method === 'POST' && body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined }));
    let j = null; try { j = await r.clone().json(); } catch {}
    return { s: r.status, b: j, h: r.headers };
  };
};
const reset = () => { G.acks = []; G.gets = []; D.calls = []; D.applyResult = 'applied'; D.applyError = null; G.down = false; D.filters = []; };
const applies = () => D.calls.filter((c) => c[0] === 'play_apply').map((c) => c[1]);

(async () => {
  // ---------------- play-verify ----------------
  let V = load('play-verify');
  const VU = 'http://x/play-verify', AUTH = { Authorization: 'Bearer good-jwt', 'content-type': 'application/json' };
  let r = await V('OPTIONS', VU); ok(r.s === 200 && /authorization/i.test(r.h.get('access-control-allow-headers') || ''), 'V1 OPTIONS answers with CORS');
  r = await V('GET', VU); ok(r.s === 405, 'V1 only POST');
  r = await load('play-verify', { PLAY_SERVICE_ACCOUNT_JSON: '' })('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-a' } }); ok(r.s === 503, 'V2 no service account -> 503');
  r = await V('POST', VU, { body: { purchaseToken: 'tok-a' } }); ok(r.s === 401, 'V3 no sign-in -> 401');
  r = await V('POST', VU, { headers: { Authorization: 'Bearer nope' }, body: { purchaseToken: 'tok-a' } }); ok(r.s === 401, 'V3 bad sign-in -> 401');
  for (const b of [{}, { purchaseToken: '' }, { purchaseToken: 5 }, { purchaseToken: 'x'.repeat(600) }, '[1'])
    { r = await V('POST', VU, { headers: AUTH, body: b }); ok(r.s === 400, 'V4 bad body -> 400 (' + JSON.stringify(b).slice(0, 20) + ')'); }

  reset(); G.subs['tok-a'] = sub();
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-a' } });
  const a = applies()[0] || {};
  ok(r.s === 200 && r.b && r.b.result === 'applied' && r.b.access && r.b.access.has_access === true, 'V5 an active purchase -> 200 with the caller\'s access (' + JSON.stringify(r.b) + ')');
  ok(G.jwtClaims && G.jwtClaims.iss === 'play-api@example.iam.gserviceaccount.com' && G.jwtClaims.scope === 'https://www.googleapis.com/auth/androidpublisher'
    && G.jwtClaims.aud === 'https://oauth2.googleapis.com/token' && G.jwtClaims.exp - G.jwtClaims.iat === 3600, 'V5 the service account token is RS256 with iss, scope, aud and one hour');
  ok(G.gets.length === 1 && G.gets[0].pkg === 'co.vaultit.app' && G.gets[0].token === 'tok-a', 'V5 Google is read for co.vaultit.app and the token');
  ok(a.p_user === UID && a.p_token === 'tok-a' && a.p_product === 'vaulter_month' && a.p_base_plan === 'monthly' && a.p_tier === 'vaulter' && a.p_billing === 'month'
    && a.p_state === 'active' && a.p_period_end === '2030-02-01T10:00:00.000Z' && a.p_grace_until === null && /^verify:/.test(a.p_message_id) && !isNaN(Date.parse(a.p_event_time)),
    'V5 play_apply gets the caller and the mapped facts (' + JSON.stringify(a) + ')');
  ok(G.acks.length === 1 && G.acks[0].product === 'vaulter_month' && G.acks[0].token === 'tok-a' && G.acks[0].method === 'POST' && G.acks[0].pkg === 'co.vaultit.app', 'V5 the purchase is acknowledged');
  ok(D.calls.some((c) => c[0] === 'vi_access_for' && c[1].p_uid === UID), 'V5 the access answer is the caller\'s own');
  reset(); G.subs['tok-a'] = sub({ acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED' });
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-a' } }); ok(r.s === 200 && G.acks.length === 0, 'V6 already acknowledged: not again');
  reset(); G.subs['tok-a'] = sub({ subscriptionState: 'SUBSCRIPTION_STATE_ON_HOLD' });
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-a' } }); ok(r.s === 200 && G.acks.length === 0 && applies()[0].p_state === 'on_hold', 'V6 on hold: written, not acknowledged');
  reset(); G.subs['tok-c'] = sub({ subscriptionState: 'SUBSCRIPTION_STATE_CANCELED' });
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-c' } }); ok(r.s === 200 && G.acks.length === 1, 'V6 cancelled with paid time left: acknowledged (else Google refunds it after 3 days)');
  reset(); G.subs['tok-c'] = sub({ subscriptionState: 'SUBSCRIPTION_STATE_CANCELED' }, { expiryTime: '2020-01-01T00:00:00Z' });
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-c' } }); ok(r.s === 200 && G.acks.length === 0, 'V6 cancelled and over: not acknowledged');
  ok(TAG(UID).length === 64 && /^[0-9a-f]{64}$/.test(TAG(UID)), 'V7 the tag is 64 lowercase hex characters (Google allows 64)');
  for (const [why, ext] of [['no account identifiers', undefined], ['no account tag', { externalAccountId: 'x' }], ['an empty account tag', { obfuscatedExternalAccountId: '' }]]) {
    reset(); G.subs['tok-n'] = sub({ externalAccountIdentifiers: ext });
    r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-n' } });
    ok(r.s === 403 && r.b.error === 'no_account_tag' && applies().length === 0 && G.acks.length === 0, `V7 owner 12 Dec: a purchase with ${why} is refused 403 no_account_tag, nothing written, not acknowledged`);
  }
  reset(); G.subs['tok-u2'] = sub({ externalAccountIdentifiers: { obfuscatedExternalAccountId: UID } });
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-u2' } }); ok(r.s === 403 && applies().length === 0 && G.acks.length === 0, 'V7 a plain user id as the tag is refused (owner, 11 Dec: the tag is a hash)');
  reset(); G.subs['tok-b'] = sub({ externalAccountIdentifiers: { obfuscatedExternalAccountId: TAG(OTHER) } });
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-b' } }); ok(r.s === 403 && applies().length === 0 && G.acks.length === 0, 'V7 a purchase made for another account -> 403, nothing written or acknowledged');
  reset(); G.subs['tok-a'] = sub(); D.applyResult = 'token_other_account';
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-a' } }); ok(r.s === 409 && G.acks.length === 0, 'V8 token bound to another account -> 409, not acknowledged');
  reset(); D.applyResult = 'trial_ineligible'; G.subs['tok-tr'] = sub({}, { productId: 'vaulter_month_trial', offerPhase: { freeTrial: {} } });
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-tr' } });
  ok(r.s === 403 && r.b.error === 'trial_used' && G.acks.length === 0, 'V8 a trial purchase on an account that has had a trial -> 403 trial_used, not acknowledged (Google refunds it)');
  ok(applies()[0] && applies()[0].p_product === 'vaulter_month_trial' && applies()[0].p_tier === 'vaulter' && applies()[0].p_state === 'trial', 'V8 the trial product is sent as vaulter_month_trial, tier vaulter, state trial');
  reset(); G.subs['tok-tr'] = sub({}, { productId: 'vaulter_month_trial', offerPhase: { freeTrial: {} } });
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-tr' } }); ok(r.s === 200 && G.acks.length === 1, 'V8 an eligible trial purchase is applied and acknowledged');
  reset(); D.applyResult = 'conflict'; r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-a' } }); ok(r.s === 200 && r.b.result === 'conflict' && G.acks.length === 1, 'V8 a double subscription is applied, acknowledged and reported');
  reset(); G.subs['tok-p'] = sub({ subscriptionState: 'SUBSCRIPTION_STATE_PENDING' });
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-p' } }); ok(r.s === 202 && applies().length === 0, 'V9 pending -> 202, nothing written');
  reset(); G.subs['tok-u'] = sub({}, { productId: 'founder_once', offerDetails: { basePlanId: 'once' } });
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-u' } }); ok(r.s === 422 && applies().length === 0 && G.acks.length === 0, 'V10 unknown product -> 422');
  reset(); G.subs['tok-t'] = sub({ testPurchase: {} });
  r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-t' } }); ok(r.s === 422 && r.b.error === 'test_purchase' && applies().length === 0, 'V11 a licence-test purchase is refused');
  r = await load('play-verify', { PLAY_ALLOW_TEST: '1' })('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-t' } }); ok(r.s === 200, 'V11 allowed with PLAY_ALLOW_TEST=1');
  reset(); r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-none' } }); ok(r.s === 400 && r.b.error === 'unknown_purchase', 'V12 Google holds no such purchase -> 400');
  reset(); r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'bad-token' } }); ok(r.s === 400 && r.b.error === 'unknown_purchase' && applies().length === 0, 'V12 Google says the token is malformed (400 invalidValue) -> 400, not 502');
  reset(); G.down = true; r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-a' } }); ok(r.s === 502 && applies().length === 0, 'V12 Google down -> 502');
  reset(); D.applyError = 'db down'; r = await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-a' } }); ok(r.s === 500 && G.acks.length === 0, 'V12 database error -> 500, not acknowledged');
  const before = G.tokenPosts; reset(); await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-a' } }); await V('POST', VU, { headers: AUTH, body: { purchaseToken: 'tok-a' } });
  ok(G.tokenPosts === before, 'V13 the access token is reused while valid (' + G.tokenPosts + ' exchanges)');

  // ---------------- play-rtdn ----------------
  const R = load('play-rtdn'); const RU = 'http://x/play-rtdn?token=rtdn-test-secret';
  let mid = 0;
  const push = (dn, o = {}) => ({ message: { data: Buffer.from(typeof dn === 'string' ? dn : JSON.stringify(dn)).toString('base64'), messageId: o.noId ? undefined : String(o.id || ('9' + (++mid))), publishTime: '2027-01-05T10:00:01Z' }, subscription: 'projects/p/subscriptions/s' });
  const dn = (inner, o = {}) => ({ version: '1.0', packageName: o.pkg || 'co.vaultit.app', eventTimeMillis: o.ms || '1799143200000', ...inner });
  const sn = (type, token) => ({ subscriptionNotification: { version: '1.0', notificationType: type, purchaseToken: token } });
  r = await load('play-rtdn', { PLAY_RTDN_SECRET: '' })('POST', RU, { body: push(dn(sn(4, 'tok-a'))) }); ok(r.s === 503, 'R1 no secret set -> 503');
  r = await R('POST', 'http://x/play-rtdn?token=wrong', { body: push(dn(sn(4, 'tok-a'))) }); ok(r.s === 401, 'R1 wrong secret -> 401');
  r = await R('POST', 'http://x/play-rtdn', { body: push(dn(sn(4, 'tok-a'))) }); ok(r.s === 401, 'R1 no secret -> 401');
  r = await R('GET', RU); ok(r.s === 405, 'R1 only POST');
  reset(); r = await R('POST', RU, { body: push(dn({ testNotification: { version: '1.0' } })) }); ok(r.s === 200 && G.gets.length === 0 && applies().length === 0, 'R2 a test notification -> 200, no Google read');
  reset(); r = await R('POST', RU, { body: push(dn(sn(4, 'tok-a'), { pkg: 'com.someone.else' })) }); ok(r.s === 200 && G.gets.length === 0 && applies().length === 0, 'R3 another package -> ignored');
  reset(); G.subs['tok-a'] = sub();
  r = await R('POST', RU, { body: push(dn(sn(4, 'tok-a')), { id: 'm-42' }) });
  let p = applies()[0] || {};
  ok(r.s === 200 && p.p_message_id === 'rtdn:m-42' && p.p_event_time === new Date(1799143200000).toISOString() && p.p_user === UID && p.p_token === 'tok-a' && p.p_state === 'active',
    'R4 a subscription notification is read and applied (' + JSON.stringify(p) + ')');
  ok(G.acks.length === 1, 'R4 a pending acknowledgement is made');
  ok(D.calls.some((c) => c[0] === 'play_account_for_tag' && c[1].p_tag === TAG(UID)), 'R4 the account is found from the hashed tag by the server');
  for (const [tag, why] of [[UID, 'a plain user id'], ['not-a-tag', 'not a hash'], [TAG('33333333-3333-4333-8333-333333333333'), 'a hash of no account']]) {
    reset(); G.subs['tok-x'] = sub({ externalAccountIdentifiers: { obfuscatedExternalAccountId: tag } });
    await R('POST', RU, { body: push(dn(sn(2, 'tok-x'))) }); ok(applies()[0] && applies()[0].p_user === null, 'R5 ' + why + ' as the tag is passed as no account (the token finds it)');
  }
  reset(); G.subs['tok-a'] = sub({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED' });
  await R('POST', RU, { body: push(dn(sn(12, 'tok-a'))) }); ok(applies()[0] && applies()[0].p_state === 'refunded' && G.acks.length === 0, 'R6 REVOKED -> refunded, not acknowledged');
  reset(); await R('POST', RU, { body: push(dn({ voidedPurchaseNotification: { purchaseToken: 'tok-a', orderId: 'GPA.1', productType: 1, refundType: 1 } })) });
  ok(applies()[0] && applies()[0].p_state === 'refunded', 'R7 a voided subscription -> refunded');
  reset(); r = await R('POST', RU, { body: push(dn({ voidedPurchaseNotification: { purchaseToken: 'tok-a', orderId: 'GPA.2', productType: 2, refundType: 1 } })) });
  ok(r.s === 200 && applies().length === 0, 'R7 a voided one-time product -> ignored');
  G.subs['tok-a'] = sub();
  for (const res of ['no_user', 'duplicate', 'stale', 'token_other_account', 'trial_ineligible', 'refunded_final']) { reset(); D.applyResult = res; r = await R('POST', RU, { body: push(dn(sn(2, 'tok-a'))) }); ok(r.s === 200 && G.acks.length === 0, `R8 ${res} is final: 200, no retry, no acknowledgement`); }
  reset(); G.down = true; r = await R('POST', RU, { body: push(dn(sn(2, 'tok-a'))) }); ok(r.s === 500, 'R9 Google down -> 500 (retry)');
  reset(); D.applyError = 'db'; r = await R('POST', RU, { body: push(dn(sn(2, 'tok-a'))) }); ok(r.s === 500, 'R9 database error -> 500 (retry)');
  reset(); r = await R('POST', RU, { body: push(dn(sn(2, 'bad-token'))) }); ok(r.s === 200 && applies().length === 0, 'R9 a malformed token (Google 400) -> 200, ignored: Pub/Sub must not retry it forever');
  reset(); r = await R('POST', RU, { body: push(dn(sn(13, 'tok-gone'))) }); ok(r.s === 200 && applies().length === 0, 'R9 Google no longer holds the token -> 200, ignored');
  reset();
  r = await R('POST', RU, { body: { message: { data: '%%%not base64', messageId: '1' } } }); ok(r.s === 200 && applies().length === 0, 'R10 bad base64 -> ignored');
  r = await R('POST', RU, { body: push('{not json') }); ok(r.s === 200 && applies().length === 0, 'R10 bad JSON -> ignored');
  r = await R('POST', RU, { body: push(dn(sn(2, 'tok-a')), { noId: true }) }); ok(r.s === 200 && applies().length === 0, 'R10 no messageId -> ignored');
  r = await R('POST', RU, { body: '{' }); ok(r.s === 200 && applies().length === 0, 'R10 a body that is not JSON -> ignored');
  r = await R('POST', RU, { body: push(dn({ oneTimeProductNotification: { version: '1.0', notificationType: 1, purchaseToken: 't', sku: 's' } })) }); ok(r.s === 200 && applies().length === 0 && G.gets.length === 0, 'R11 a one-time product notification -> ignored');

  // ---------------- play-reconcile ----------------
  const C = load('play-reconcile'); const CU = 'http://x/play-reconcile';
  r = await load('play-reconcile', { PLAY_RECONCILE_SECRET: '' })('POST', CU, { headers: { 'x-reconcile-secret': 'x' } }); ok(r.s === 503, 'C1 no secret set -> 503');
  r = await C('POST', CU, { headers: { 'x-reconcile-secret': 'wrong' } }); ok(r.s === 401, 'C1 wrong secret -> 401');
  r = await C('POST', CU); ok(r.s === 401, 'C1 no secret -> 401');
  reset(); G.subs['tok-r1'] = sub({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED' }, { expiryTime: '2026-11-01T00:00:00Z' }); G.subs['tok-r2'] = sub();
  D.rows = [{ user_id: UID, provider_ref: 'tok-r1', state: 'active' }, { user_id: UID, provider_ref: 'tok-gone', state: 'active' }, { user_id: OTHER, provider_ref: 'tok-r2', state: 'trial' }];
  r = await C('POST', CU, { headers: { 'x-reconcile-secret': 'rec-test-secret' } });
  const ap = applies(); const day = new Date().toISOString().slice(0, 10);
  ok(r.s === 200 && r.b && r.b.read === 3 && r.b.applied === 2 && r.b.gone === 1 && r.b.errors === 0, 'C2 three rows read, two applied, one gone (' + JSON.stringify(r.b) + ')');
  ok(ap.length === 2 && ap[0].p_message_id === `reconcile:${day}:tok-r1` && ap[0].p_user === null && ap[0].p_state === 'cancelled' && ap[1].p_token === 'tok-r2', 'C2 applied as reconcile:<day>:<token> with no account');
  ok(D.filters.some((f) => f[0] === 'eq' && f[1] === 'provider' && f[2] === 'play') && D.filters.some((f) => f[0] === 'neq' && f[1] === 'state' && f[2] === 'refunded') && D.filters.some((f) => f[0] === 'or' && /state\.in\.\(trial,active,grace,on_hold\)/.test(f[1]) && /period_end\.gt\./.test(f[1])), 'C2 only Play rows that are live or ended recently are read, never a refunded one');
  ok(G.acks.length === 1 && G.acks[0].token === 'tok-r2', 'C2 a pending acknowledgement is made for a live purchase only');
  reset(); D.rows = [{ provider_ref: 'tok-r2' }, { provider_ref: 'tok-r1' }]; let n = 0;
  const realFetch = globalThis.fetch; globalThis.fetch = async (u, i) => { if (/subscriptionsv2/.test(String(u)) && n++ === 0) return new Response('{}', { status: 500 }); return realFetch(u, i); };
  r = await C('POST', CU, { headers: { 'x-reconcile-secret': 'rec-test-secret' } }); globalThis.fetch = realFetch;
  ok(r.s === 200 && r.b.errors === 1 && r.b.applied === 1, 'C2 one failed read does not stop the rest (' + JSON.stringify(r.b) + ')');

  console.log(fails ? 'FAILURES ' + fails : 'all passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL: crashed: ' + (e && e.stack || e)); console.log('FAILURES 1'); process.exit(1); });
