// The trial reminder emails, day 23 and day 29 (owner, 28 and 29 Nov 2026: "Reminder emails on day 23 and day 29 from hello@vault-it.co", tone
// "Progress-led", through Resend like send-auth-email). The edge function supabase/functions/trial-reminders: selection (logic.ts), the emails
// (email.ts) and the handler (index.ts) with an in-memory stand-in for the database and for Resend. The SQL side is tests/test_019.mjs.
//   1  selection, London calendar days from started_at, fixed dates (trial started 2026-12-02 14:05, ends 2027-01-01 14:05):
//      day 22 no · day 23 yes · day 23 already sent no · day 26 still sends day 23 (catch-up) · day 27 no · day 29 yes · day 30 before the end yes ·
//      ended no · opted out no · on a plan no · free-access list no · day 29 sent no · a missed day 23 is not sent late on day 29 as day 23
//   2  the London day, not the UTC day: a trial started 23:30 UTC in June (00:30 BST next day) is on day 22, not 23, at 23:30 UTC 23 days later
//   3  the emails (HTML and text): no em dashes, the FCA line, who sends it and where, why you got it, a stop link, no money figures except the plan
//      prices (which equal VI_PLANS in src/app/paywall/stripe-config.js: beta prices for a trial that started before 22 Feb 2027, after-beta prices
//      after), "Choose a plan" to https://app.vault-it.co/, day 29 shorter than day 23, nothing from a person's data in either
//   4  the handler: refused without the schedule key; ?dry=1 lists who would get what and sends and records nothing; a real run sends once and a
//      second run sends nothing; a claim lost to another run sends nothing; a failed send releases the claim; List-Unsubscribe headers; sender
//      hello@vault-it.co; the stop link needs a valid signature, records the opt-out, and a bad one records nothing
// Hand-worked: started 2 Dec 14:05, day n = 2 Dec + n days, so day 23 = 25 Dec and the trial ends 1 Jan 14:05, 7 days later; day 29 = 31 Dec, ends tomorrow.
const fs = require('fs'), path = require('path'), vm = require('vm'), esbuild = require('esbuild');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(require('./lib/vi').ROOT);
const FN = path.join(ROOT, 'supabase/functions/trial-reminders/');

async function load(file, globals = {}) {
  const r = await esbuild.build({
    entryPoints: [FN + file], bundle: true, write: false, format: 'cjs', platform: 'neutral', logLevel: 'silent',
    plugins: [{ name: 'url', setup(b) {
      b.onResolve({ filter: /^https:\/\// }, (a) => ({ path: a.path, namespace: 'url' }));
      b.onLoad({ filter: /.*/, namespace: 'url' }, () => ({ contents: 'export const createClient = (...a) => globalThis.__createClient(...a)', loader: 'js' }));
    } }],
  });
  const mod = { exports: {} };
  vm.runInNewContext(r.outputFiles[0].text, { module: mod, exports: mod.exports, console, URL, URLSearchParams, Request, Response, Headers, TextEncoder, crypto, Date, Intl, Math, JSON, Promise, setTimeout, AbortSignal, ...globals }, { filename: file });
  return mod.exports;
}

// the app's own plan prices
const cfg = fs.readFileSync(path.join(ROOT, 'src/app/paywall/stripe-config.js'), 'utf8');
const VI_PLANS = new Function(cfg.slice(cfg.indexOf('var VI_PLANS = {'), cfg.indexOf('};', cfg.indexOf('var VI_PLANS = {')) + 2) + '\nreturn VI_PLANS;')();
const money = (v) => '£' + v.toFixed(2).replace(/\.00$/, '');
const BETA = Object.values(VI_PLANS).filter((p) => p.tester).map((p) => money(p.tester));
const AFTER = Object.values(VI_PLANS).map((p) => money(p.price));

(async () => {
  const L = await load('logic.ts'), E = await load('email.ts');

  // 1 selection
  const S = '2026-12-02T14:05:00Z', EN = '2027-01-01T14:05:00Z';
  const cand = (o = {}) => ({ user_id: 'u1', email: 'a@example.com', started_at: S, ends_at: EN, on_plan: false, free_listed: false, opted_out: false, sent: [], ...o });
  const kind = (o, now) => L.dueKind(cand(o), new Date(now));
  ok(kind({}, '2026-12-24T09:00:00Z') === null, '1 day 22 (24 Dec): nothing');
  ok(kind({}, '2026-12-25T09:00:00Z') === 'day23', '1 day 23 (25 Dec): day23');
  ok(kind({ sent: ['day23'] }, '2026-12-25T09:00:00Z') === null, '1 day 23 sent already: nothing (once only)');
  ok(kind({}, '2026-12-28T09:00:00Z') === 'day23', '1 day 26: the day 23 email still goes if the run was missed');
  ok(kind({}, '2026-12-29T09:00:00Z') === null, '1 day 27: too late for day 23 ("7 days left" would be wrong)');
  ok(kind({ sent: ['day23'] }, '2026-12-31T09:00:00Z') === 'day29', '1 day 29 (31 Dec): day29');
  ok(kind({}, '2026-12-31T09:00:00Z') === 'day29', '1 day 29 with day 23 never sent: day29 only');
  ok(kind({ sent: ['day23', 'day29'] }, '2026-12-31T09:00:00Z') === null, '1 day 29 sent already: nothing');
  ok(kind({}, '2027-01-01T09:00:00Z') === 'day29', '1 day 30 before the trial ends: a missed day29 still goes');
  ok(kind({}, '2027-01-01T14:05:00Z') === null && kind({}, '2027-01-02T09:00:00Z') === null, '1 the trial has ended (at ends_at exactly, and after): nothing');
  ok(kind({ opted_out: true }, '2026-12-25T09:00:00Z') === null && kind({ opted_out: true }, '2026-12-31T09:00:00Z') === null, '1 opted out: nothing');
  ok(kind({ on_plan: true }, '2026-12-25T09:00:00Z') === null && kind({ on_plan: true }, '2026-12-31T09:00:00Z') === null, '1 on a plan: nothing');
  ok(kind({ free_listed: true }, '2026-12-25T09:00:00Z') === null && kind({ free_listed: true }, '2026-12-31T09:00:00Z') === null, '1 on the free-access list: nothing');
  ok(kind({ email: '' }, '2026-12-25T09:00:00Z') === null && kind({ started_at: 'junk' }, '2026-12-25T09:00:00Z') === null && kind({ ends_at: null }, '2026-12-25T09:00:00Z') === null, '1 no address, or a date that is not a date: nothing (no NaN days)');
  ok(kind({}, '2026-12-01T09:00:00Z') === null, '1 a trial that has not started: nothing');
  const list = L.selectDue([cand({ user_id: 'a' }), cand({ user_id: 'b', opted_out: true }), cand({ user_id: 'c', sent: ['day23'] }), cand({ user_id: 'd', started_at: '2026-12-08T10:00:00Z', ends_at: '2027-01-07T10:00:00Z' })], new Date('2026-12-25T09:00:00Z'));
  ok(list.length === 1 && list[0].user_id === 'a' && list[0].kind === 'day23' && list[0].daysLeft === 7, '1 selectDue picks only a, day23, 7 days left (' + JSON.stringify(list.map((x) => [x.user_id, x.kind, x.daysLeft])) + ')');
  const l29 = L.selectDue([cand()], new Date('2026-12-31T09:00:00Z'));
  ok(l29.length === 1 && l29[0].kind === 'day29' && l29[0].daysLeft === 1, '1 day 29: ends tomorrow (1 day left)');

  // 2 London day, not UTC day
  const jun = { started_at: '2026-06-01T23:30:00Z', ends_at: '2026-07-01T23:30:00Z' };
  ok(L.londonDate(new Date(jun.started_at)) === '2026-06-02', '2 23:30 UTC on 1 June is 2 June in London (BST)');
  ok(L.dayNumber(jun.started_at, new Date('2026-06-24T22:30:00Z')) === 22 && kind(jun, '2026-06-24T22:30:00Z') === null, '2 23:30 BST on 24 June is day 22 (a UTC-date count would say 23)');
  ok(L.dayNumber(jun.started_at, new Date('2026-06-24T23:30:00Z')) === 23 && kind(jun, '2026-06-24T23:30:00Z') === 'day23', '2 00:30 BST on 25 June is day 23');
  ok(Number.isNaN(L.dayNumber('junk', new Date())) || L.dayNumber('junk', new Date()) === null, '2 a bad date gives no day number');

  // 3 emails
  const ctx = (kindName, o = {}) => ({ kind: kindName, daysLeft: kindName === 'day23' ? 7 : 1, endsAt: EN, startedAt: S, stopUrl: 'https://legpubblzgknxdtvsant.supabase.co/functions/v1/trial-reminders?stop=u1.abc123&x=1', appUrl: 'https://app.vault-it.co/', ...o });
  const withMoney = (s) => (s.match(/£\s?\d[\d,]*(?:\.\d+)?/g) || []).map((x) => x.replace(/\s/g, ''));
  for (const [k, stage, set] of [['day23', 'beta', BETA], ['day29', 'beta', BETA], ['day23', 'after', AFTER], ['day29', 'after', AFTER]]) {
    const started = stage === 'beta' ? S : '2027-03-01T10:00:00Z';
    const m = E.renderReminder(ctx(k, { startedAt: started, endsAt: stage === 'beta' ? EN : '2027-03-31T10:00:00Z' }));
    const tag = k + ' ' + stage;
    ok(!/[—–]/.test(m.html + m.text + m.subject), `3 ${tag}: no em or en dashes in subject, HTML or text`);
    ok(m.html.includes('Not regulated by the FCA. Not financial advice.') && m.text.includes('Not regulated by the FCA. Not financial advice.'), `3 ${tag}: the FCA line in both`);
    ok(/PT Live Design/.test(m.html) && /A57, 11 St Mary(&#39;|')s Street, Lincoln LN5(&nbsp;| )7EQ/.test(m.html) && /A57, 11 St Mary's Street, Lincoln LN5 7EQ/.test(m.text), `3 ${tag}: who sends it and the address, in both`);
    ok(/free Vault-It trial/.test(m.text) && /free Vault-It trial/.test(m.html), `3 ${tag}: why you got it`);
    ok(m.html.includes('stop=u1.abc123&amp;x=1') && m.text.includes('?stop=u1.abc123&x=1'), `3 ${tag}: the stop link is in both (escaped in the HTML)`);
    ok(m.html.includes('href="https://app.vault-it.co/"') && m.text.includes('https://app.vault-it.co/') && /Choose a plan/.test(m.html), `3 ${tag}: "Choose a plan" goes to the app`);
    const found = new Set(withMoney(m.html + m.text));
    ok([...found].every((x) => set.includes(x)), `3 ${tag}: every £ amount is a plan price for this stage (${[...found].join(' ')})`);
    ok(/Vault<\/span><span[^>]*>-It/.test(m.html) || /Vault<span[^>]*>-It/.test(m.html), `3 ${tag}: the wordmark is text, Vault then teal -It`);
    ok(m.html.includes('#FF4D63') && m.html.includes('#F5DC4A') && /Get out of the[^<]*<span[^>]*>red<\/span>[^<]*<span[^>]*>home<\/span>/.test(m.html.replace(/\s+/g, ' ')) , `3 ${tag}: the tagline with red and home coloured`);
    ok(!/<img|<script|https?:\/\/(?!app\.vault-it\.co|legpubblzgknxdtvsant\.supabase\.co|vault-it\.co)/.test(m.html.replace(/xmlns="[^"]*"/g, '')), `3 ${tag}: no images, scripts or other hosts`);
  }
  const d23 = E.renderReminder(ctx('day23')), d29 = E.renderReminder(ctx('day29'));
  ok(/7 days left/.test(d23.subject) && /Day 23 of 30/.test(d23.text) && /Friday 1 January/.test(d23.text), '3 day 23: "7 days left", "Day 23 of 30", the end date written out (' + d23.subject + ')');
  ok(/tomorrow/i.test(d29.subject + d29.text) && /Day 29 of 30/.test(d29.text), '3 day 29: the trial ends tomorrow (' + d29.subject + ')');
  ok(/figures are kept either way/i.test(d23.text) && /figures are kept either way/i.test(d29.text), '3 both: "Your figures are kept either way."');
  const lines = (t) => t.split('\n').filter(Boolean).length;
  ok(d29.text.length < d23.text.length * 0.75 && lines(d29.text) < lines(d23.text), `3 day 29 is shorter than day 23 (${d29.text.length} v ${d23.text.length} characters)`);
  for (const [p, label] of [[VI_PLANS.vaulter_month, 'Vaulter'], [VI_PLANS.pioneer_month, 'Pioneer']]) ok(d23.text.includes(label) && d23.text.includes(money(p.tester)), `3 day 23 names ${label} at the beta monthly price ${money(p.tester)}`);
  ok(d23.text.includes('£39.99') && d23.text.includes('£49.99') && d23.text.includes('£99 once') && /Lifetime/.test(d23.text), '3 day 23: yearly prices and the Lifetime licence at £99 once');
  ok(/beta price/i.test(d23.text) && /22 February 2027/.test(d23.text), '3 a beta trial is told why it sees beta prices');
  const late = E.renderReminder(ctx('day23', { startedAt: '2027-03-01T10:00:00Z', endsAt: '2027-03-31T10:00:00Z' }));
  ok(late.text.includes('£199 once') && late.text.includes('£5.99') && !/beta price/i.test(late.text), '3 a trial started after the beta: the after-beta prices, no beta wording');
  ok(!/\bdebt(s)?\b.*\b\d+\b/i.test(d23.text.replace(/30-day|Day 23 of 30/g, '')) && !/balance|owe|mortgage|lender/i.test(d23.text + d29.text), '3 nothing about a person\'s own debts, balances or lenders');
  ok(E.PLAN_PRICES && E.PLAN_PRICES.beta.vaulter_month === VI_PLANS.vaulter_month.tester && E.PLAN_PRICES.after.founder === VI_PLANS.founder.price && E.PLAN_PRICES.beta.founder === VI_PLANS.founder.tester, '3 the price table equals VI_PLANS');
  const esc = E.renderReminder(ctx('day23', { stopUrl: 'https://x.example/?a="><script>1</script>' }));
  ok(!esc.html.includes('<script>'), '3 the stop link is escaped in the HTML');

  // 4 handler
  const KEY = 'test-key-123', RESEND = 're_test';
  const NOW = new Date('2026-12-25T09:00:00Z');
  const state = { rows: [cand({ user_id: '11111111-1111-1111-1111-111111111111', email: 'a@example.com' }), cand({ user_id: '22222222-2222-2222-2222-222222222222', email: 'b@example.com', opted_out: true })], claims: new Set(), released: [], stopped: [], rpcs: [], failClaim: new Set() };
  const sent = []; let resendFail = false;
  const client = { rpc: async (name, args) => {
    state.rpcs.push(name);
    if (name === 'trial_reminder_candidates') return { data: state.rows.map((r) => ({ ...r, sent: [...state.claims].filter((c) => c.startsWith(r.user_id + '|')).map((c) => c.split('|')[1]) })), error: null };
    if (name === 'trial_reminder_claim') { const k = args.p_user + '|' + args.p_kind; if (state.claims.has(k) || state.failClaim.has(args.p_user)) return { data: false, error: null }; state.claims.add(k); return { data: true, error: null }; }
    if (name === 'trial_reminder_release') { state.claims.delete(args.p_user + '|' + args.p_kind); state.released.push(args.p_user); return { data: null, error: null }; }
    if (name === 'trial_reminder_stop') { state.stopped.push(args.p_user); return { data: null, error: null }; }
    return { data: null, error: { message: 'unknown ' + name } };
  } };
  const env = { SUPABASE_URL: 'https://legpubblzgknxdtvsant.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'svc', RESEND_API_KEY: RESEND, TRIAL_REMINDERS_KEY: KEY };
  let handler = null;
  const fetchStub = async (url, init) => {
    if (String(url) !== 'https://api.resend.com/emails') throw new Error('unexpected host ' + url);
    if (resendFail) return { ok: false, status: 500, json: async () => ({}) };
    sent.push({ auth: init.headers.Authorization, body: JSON.parse(init.body) }); return { ok: true, status: 200, json: async () => ({ id: 'x' }) };
  };
  const M = await load('index.ts', { Deno: { env: { get: (k) => env[k] }, serve: (h) => { handler = h; } }, __createClient: () => client, fetch: fetchStub });
  ok(typeof handler === 'function' && typeof M.run === 'function', '4 the function registers a handler and exports run');
  const call = (url, init = {}) => handler(new Request(url, init));
  const BASE = 'https://legpubblzgknxdtvsant.supabase.co/functions/v1/trial-reminders';
  let r = await call(BASE, { method: 'POST' }); ok(r.status === 401, '4 no key: 401');
  r = await call(BASE, { method: 'POST', headers: { 'x-reminders-key': 'wrong' } }); ok(r.status === 401, '4 a wrong key: 401');
  r = await call(BASE, { method: 'GET', headers: { 'x-reminders-key': KEY } }); ok(r.status === 405, '4 GET with the key and no stop token: 405');
  ok(sent.length === 0 && state.claims.size === 0 && state.rpcs.length === 0, '4 the refused calls did nothing (no read, no claim, no send)');
  // dry run (the clock is fixed through run(); the handler uses the real clock, so run() is called for the dated cases)
  let out = await M.run({ db: client, now: NOW, dry: true, send: async () => { throw new Error('dry run must not send'); } });
  ok(out.dry === true && out.would_send.length === 1 && out.would_send[0].kind === 'day23' && out.would_send[0].email === 'a***@example.com' && !JSON.stringify(out).includes('a@example.com') && state.claims.size === 0, '4 dry run: one would get day23, the address masked, nothing claimed (' + JSON.stringify(out.would_send) + ')');
  out = await M.run({ db: client, now: NOW, dry: false, send: async (m) => { sent.push({ via: 'run', to: m.to, kind: m.kind }); return true; } });
  ok(out.sent === 1 && sent.length === 1 && sent[0].to === 'a@example.com' && state.claims.has('11111111-1111-1111-1111-111111111111|day23'), '4 a real run sends day23 once and records it');
  out = await M.run({ db: client, now: NOW, dry: false, send: async () => { throw new Error('must not send twice'); } });
  ok(out.sent === 0, '4 a second run sends nothing (idempotent)');
  state.claims.clear(); sent.length = 0; state.failClaim.add('11111111-1111-1111-1111-111111111111');
  out = await M.run({ db: client, now: NOW, dry: false, send: async () => { throw new Error('lost claim must not send'); } });
  ok(out.sent === 0 && out.skipped === 1, '4 a claim lost to another run sends nothing');
  state.failClaim.clear();
  out = await M.run({ db: client, now: NOW, dry: false, send: async () => false });
  ok(out.sent === 0 && out.failed === 1 && state.released.length === 1 && state.claims.size === 0, '4 a failed send releases the claim, so tomorrow tries again');
  // through the handler, with the key and a failing then working Resend; the clock is the real one, so the candidate is made due by its dates
  // Seeded from the London calendar date at midday (not "now minus 23 days minus an hour", which crossed London midnight in the first London hour
  // of the day, 00:00 to 01:00, and made the trial "6 days left" instead of 7: found 7 Dec 2026 at 00:40 UTC). Midday UTC is the same London date in
  // winter and summer time, so day 23 and 7 days left hold at any hour of the day.
  const dayAt = (n) => { const [y, m, d] = L.londonDate(new Date()).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n, 12)).toISOString(); };
  const todayStart = dayAt(-23), todayEnd = dayAt(7);
  state.rows = [cand({ user_id: '33333333-3333-3333-3333-333333333333', email: 'c@example.com', started_at: todayStart, ends_at: todayEnd })]; state.claims.clear(); state.released.length = 0; sent.length = 0;
  resendFail = true; r = await call(BASE, { method: 'POST', headers: { 'x-reminders-key': KEY } }); let j = await r.json();
  ok(r.status === 200 && j.sent === 0 && j.failed === 1 && state.claims.size === 0, '4 handler: Resend refusing leaves nothing recorded (' + JSON.stringify(j) + ')');
  resendFail = false; r = await call(BASE + '?dry=1', { method: 'POST', headers: { 'x-reminders-key': KEY } }); j = await r.json();
  ok(j.dry === true && j.would_send.length === 1 && sent.length === 0 && state.claims.size === 0, '4 handler ?dry=1: lists, sends and records nothing (' + JSON.stringify(j.would_send) + ')');
  r = await call(BASE, { method: 'POST', headers: { 'x-reminders-key': KEY } }); j = await r.json();
  const mail = sent[0] && sent[0].body;
  ok(j.sent === 1 && mail && mail.from === 'Vault-It <hello@vault-it.co>' && mail.to.length === 1 && mail.to[0] === 'c@example.com' && sent[0].auth === 'Bearer ' + RESEND, '4 handler: sent through Resend from hello@vault-it.co to that one address');
  ok(mail && /<https:\/\/legpubblzgknxdtvsant\.supabase\.co\/functions\/v1\/trial-reminders\?stop=33333333-3333-3333-3333-333333333333\.[0-9a-f]{64}>/.test(mail.headers['List-Unsubscribe']) && mail.headers['List-Unsubscribe-Post'] === 'List-Unsubscribe=One-Click', '4 List-Unsubscribe (one click) carries the signed stop link');
  ok(mail && typeof mail.html === 'string' && typeof mail.text === 'string' && /7 days left/.test(mail.subject), '4 HTML and text parts and the subject are sent');
  r = await call(BASE, { method: 'POST', headers: { 'x-reminders-key': KEY } }); j = await r.json(); ok(j.sent === 0 && sent.length === 1, '4 handler: running again the same day sends nothing');
  // stop link
  const token = (mail.headers['List-Unsubscribe'].match(/stop=([^>]+)>/) || [])[1];
  r = await call(BASE + '?stop=' + token, { method: 'GET' });
  ok(r.status === 200 && state.stopped.join() === '33333333-3333-3333-3333-333333333333' && /no more|will not/i.test(await r.text()), '4 the stop link (GET) records the opt-out and says so');
  state.stopped.length = 0; r = await call(BASE + '?stop=' + token, { method: 'POST', body: 'List-Unsubscribe=One-Click' });
  ok(r.status === 200 && state.stopped.length === 1, '4 the one-click POST from a mail app records it too');
  state.stopped.length = 0;
  const bad = token.replace(/.$/, (c) => (c === '0' ? '1' : '0'));
  for (const t of [bad, 'junk', '33333333-3333-3333-3333-333333333333.', '44444444-4444-4444-4444-444444444444.' + token.split('.')[1], '']) {
    r = await call(BASE + '?stop=' + t, { method: 'GET' }); ok(r.status === 400, '4 a bad stop token is refused (' + t.slice(0, 20) + ')');
  }
  ok(state.stopped.length === 0, '4 and records nothing');
  env.TRIAL_REMINDERS_KEY = ''; r = await call(BASE + '?stop=' + token); ok(r.status === 400 || r.status === 401, '4 with no key set at all, even a stop link is refused');
  r = await call(BASE, { method: 'POST', headers: { 'x-reminders-key': '' } }); ok(r.status === 401, '4 with no key set, an empty key is not a match');
  env.TRIAL_REMINDERS_KEY = KEY;
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL: threw', e && e.stack || e); process.exit(1); });
