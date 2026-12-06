// The Founding Member email sequence (owner, 6 Dec 2026 pick "Email engine live"): supabase/functions/founding-sequence: who is due which email
// today (logic.ts), the five emails (email.ts), the handler (index.ts, with an in-memory stand-in for the database and the mail provider), and the
// dry-run renderer (tools/render_founding_emails.js). The SQL side is tests/test_022.mjs. Nothing is sent: HTTP is a stand-in, addresses are example.com.
//   1  schedule, London calendar days from confirmed_at, emails on days 0, 2, 5, 9, 14, weekdays only, one a day, once each, in order, never mid-sequence
//   2  consent filter again in code: not confirmed, no consent, unsubscribed, on a plan: nothing
//   3  switches: no enabled steps sends nothing; a step whose copy still carries a [solicitor] marker is never due; the sequence stops at the beta close
//   4  the emails: every one has the unsubscribe link, the company footer, the FCA line, no em dashes, Founding Member, prices equal VI_PLANS,
//      the beta end date, no counter, tagged app links; only email 3 is held by [solicitor]
//   5  the handler: refused without the key; live run needs steps, the mail key and the pepper; dry run sends and records nothing; a real run sends once and
//      a second run sends nothing; a lost claim sends nothing; a failed send releases the claim; List-Unsubscribe headers; Lettermint when MAIL_PROVIDER says so
//   6  the unsubscribe link is signed exactly as waitlist-join signs it (same id, same pepper, same signature)
//   7  tools/render_founding_emails.js writes all five mails as .html and .txt
// Hand-worked: confirmed Mon 7 Dec 2026 10:00 UTC (a Monday in London too). Day 2 = Wed 9 Dec. Day 5 = Sat 12 Dec, so email 3 waits for Mon 14 Dec. Day 9 = Wed 16 Dec.
// Day 14 = Mon 21 Dec. A person confirming on Sat 12 Dec gets email 1 on Mon 14 Dec and email 2 on Tue 15 Dec.
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), esbuild = require('esbuild'), cp = require('child_process');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(require('./lib/vi').ROOT);
const FN = path.join(ROOT, 'supabase/functions/founding-sequence/');

async function load(entry, globals = {}) {
  const r = await esbuild.build({
    entryPoints: [entry], bundle: true, write: false, format: 'cjs', platform: 'neutral', logLevel: 'silent',
    plugins: [{ name: 'url', setup(b) {
      b.onResolve({ filter: /^https:\/\// }, (a) => ({ path: a.path, namespace: 'url' }));
      b.onLoad({ filter: /.*/, namespace: 'url' }, () => ({ contents: 'export const createClient = (...a) => globalThis.__createClient(...a)', loader: 'js' }));
    } }],
  });
  const mod = { exports: {} };
  vm.runInNewContext(r.outputFiles[0].text, { module: mod, exports: mod.exports, console, URL, URLSearchParams, Request, Response, Headers, TextEncoder, crypto, Date, Intl, Math, JSON, Promise, setTimeout, AbortSignal, ...globals }, { filename: entry });
  return mod.exports;
}
const cfg = fs.readFileSync(path.join(ROOT, 'src/app/paywall/stripe-config.js'), 'utf8');
const VI_PLANS = new Function(cfg.slice(cfg.indexOf('var VI_PLANS = {'), cfg.indexOf('};', cfg.indexOf('var VI_PLANS = {')) + 2) + '\nreturn VI_PLANS;')();
const money = (v) => '£' + v.toFixed(2).replace(/\.00$/, '');

(async () => {
  const L = await load(FN + 'logic.ts'), E = await load(FN + 'email.ts');
  const T = (s) => new Date(s);
  const m = (o = {}) => ({ id: 'a1', email: 'a@example.com', status: 'confirmed', marketing_consent: true, confirmed_at: '2026-12-07T10:00:00Z', sent: [], last_sent_at: null, on_plan: false, ...o });
  const step = (member, now, opts) => { const d = L.selectDue([member], T(now), opts); return d.length ? d[0].step : null; };

  // 1 schedule
  ok(step(m(), '2026-12-07T09:00:00Z') === null, '1 before the person has confirmed: nothing');
  ok(step(m(), '2026-12-07T11:00:00Z') === 1, '1 day 0 (Mon 7 Dec): email 1');
  ok(step(m({ sent: [1], last_sent_at: '2026-12-07T11:00:00Z' }), '2026-12-08T09:00:00Z') === null, '1 day 1: nothing');
  ok(step(m({ sent: [1], last_sent_at: '2026-12-07T11:00:00Z' }), '2026-12-09T09:00:00Z') === 2, '1 day 2 (Wed 9 Dec): email 2');
  ok(step(m({ sent: [1, 2], last_sent_at: '2026-12-09T09:00:00Z' }), '2026-12-12T09:00:00Z') === null, '1 day 5 is a Saturday: no weekend send');
  ok(step(m({ sent: [1, 2], last_sent_at: '2026-12-09T09:00:00Z' }), '2026-12-13T09:00:00Z') === null, '1 Sunday: no send');
  ok(step(m({ sent: [1, 2], last_sent_at: '2026-12-09T09:00:00Z' }), '2026-12-14T09:00:00Z') === 3, '1 Monday 14 Dec: email 3 goes (two days late, still in its window)');
  ok(step(m({ sent: [1, 2, 3], last_sent_at: '2026-12-14T09:00:00Z' }), '2026-12-14T15:00:00Z') === null, '1 never two emails in one London day');
  ok(step(m({ sent: [1, 2, 3], last_sent_at: '2026-12-14T09:00:00Z' }), '2026-12-15T09:00:00Z') === null, '1 Tuesday 15 Dec (day 8): email 4 is not due before day 9');
  ok(step(m({ sent: [1, 2, 3], last_sent_at: '2026-12-14T09:00:00Z' }), '2026-12-16T09:00:00Z') === 4, '1 day 9 (Wed 16 Dec): email 4');
  ok(step(m({ sent: [1, 2, 3, 4], last_sent_at: '2026-12-16T09:00:00Z' }), '2026-12-21T09:00:00Z') === 5, '1 day 14 (Mon 21 Dec): email 5');
  ok(step(m({ sent: [1, 2, 3, 4, 5], last_sent_at: '2026-12-21T09:00:00Z' }), '2026-12-22T09:00:00Z') === null, '1 all five sent: nothing more');
  const sat = m({ confirmed_at: '2026-12-12T10:00:00Z' });
  ok(step(sat, '2026-12-12T11:00:00Z') === null && step(sat, '2026-12-14T09:00:00Z') === 1, '1 confirmed on a Saturday: email 1 goes Monday');
  ok(step(m({ confirmed_at: '2026-12-12T10:00:00Z', sent: [1], last_sent_at: '2026-12-14T09:00:00Z' }), '2026-12-15T09:00:00Z') === 2, '1 and email 2 the day after (day 3)');
  ok(step(m({ sent: [4], last_sent_at: '2026-12-16T09:00:00Z' }), '2026-12-17T09:00:00Z') === null, '1 someone past email 3 never gets email 3 afterwards (order kept)');
  ok(step(m({ confirmed_at: '2026-11-25T10:00:00Z' }), '2026-12-07T11:00:00Z') === null, '1 an older member who got nothing is not started mid-way (no back-catalogue send)');
  ok(step(m({ confirmed_at: '2026-11-30T10:00:00Z' }), '2026-12-07T11:00:00Z') === 1, '1 but a member 7 days after confirming still gets email 1 (a missed week is caught up)');
  ok(step(m({ sent: [1, 2, 3, 4], last_sent_at: '2026-12-16T09:00:00Z' }), '2027-01-04T09:00:00Z') === null, '1 an email more than 7 days past its day is dropped, not sent late');
  ok(step(m({ confirmed_at: '2026-06-01T23:30:00Z' }), '2026-06-02T08:00:00Z') === 1 && L.dayNumber('2026-06-01T23:30:00Z', T('2026-06-03T22:30:00Z')) === 1, '1 the London day, not the UTC day (23:30 UTC on 1 June is 00:30 BST on 2 June: day 1 at 22:30 UTC on 3 June, not day 2)');

  // 2 consent filter in code
  ok(step(m({ status: 'pending' }), '2026-12-07T11:00:00Z') === null && step(m({ status: 'unsubscribed' }), '2026-12-07T11:00:00Z') === null, '2 pending or unsubscribed: nothing');
  ok(step(m({ marketing_consent: false }), '2026-12-07T11:00:00Z') === null, '2 confirmed without the news and offers tick: nothing (email 1 included)');
  ok(step(m({ on_plan: true }), '2026-12-07T11:00:00Z') === null, '2 already on a plan or a founder: nothing');
  ok(step(m({ confirmed_at: null }), '2026-12-07T11:00:00Z') === null && L.selectDue(null, T('2026-12-07T11:00:00Z')).length === 0, '2 no confirmation time, or no list: nothing');

  // 3 switches
  ok(step(m(), '2026-12-07T11:00:00Z', { enabled: [] }) === null, '3 no enabled steps: nothing');
  ok(step(m(), '2026-12-07T11:00:00Z', { enabled: [2, 4] }) === null && step(m({ sent: [], confirmed_at: '2026-12-07T10:00:00Z' }), '2026-12-09T09:00:00Z', { enabled: [2, 4] }) === null, '3 a person who has had nothing starts only at email 1: with email 1 off, no one starts');
  ok(step(m({ sent: [1, 2], last_sent_at: '2026-12-09T09:00:00Z' }), '2026-12-14T09:00:00Z', { enabled: [1, 2, 4, 5] }) === null, '3 email 3 switched off: on day 7 nothing is due');
  ok(step(m({ sent: [1, 2], last_sent_at: '2026-12-09T09:00:00Z' }), '2026-12-16T09:00:00Z', { enabled: [1, 2, 4, 5] }) === 4, '3 email 3 switched off: email 4 still goes on day 9');
  ok(step(m({ sent: [1, 2], last_sent_at: '2026-12-09T09:00:00Z' }), '2026-12-14T09:00:00Z', { blocked: [3] }) === null, '3 a blocked step is skipped like a switched-off one');
  ok(step(m({ confirmed_at: '2027-02-15T10:00:00Z' }), '2027-02-16T11:00:00Z') === 1 && step(m({ confirmed_at: '2027-02-15T10:00:00Z', sent: [1], last_sent_at: '2027-02-16T09:00:00Z' }), '2027-02-22T09:00:00Z') === null, '3 nothing goes on or after 22 Feb 2027 (the beta close): the copy names beta prices');
  ok(step(m({ confirmed_at: '2027-02-15T10:00:00Z', sent: [1], last_sent_at: '2027-02-16T09:00:00Z' }), '2027-02-18T09:00:00Z') === 2, '3 day 3 on 18 Feb 2027 (a Thursday), before the close: email 2 still goes');

  // 4 the emails
  const UNSUB = 'https://vault-it.co/sign-up/unsubscribe?u=ID&s=SIG';
  const mails = [1, 2, 3, 4, 5].map((n) => ({ n, ...E.renderEmail({ step: n, unsubUrl: UNSUB, appUrl: 'https://app.vault-it.co/' }) }));
  const FOOT = 'Vault-It Ltd, company 17616791, 116 Cannon Street, Lincoln LN2 5EF';
  for (const x of mails) {
    const all = x.subject + x.html + x.text;
    ok(x.html.includes(UNSUB.replace(/&/g, '&amp;')) && x.text.includes(UNSUB), `4 email ${x.n}: unsubscribe link in the HTML and the text`);
    ok(x.html.replace(/&nbsp;/g, ' ').includes(FOOT.replace(/&/g, '&amp;')) && x.text.includes(FOOT) && x.html.includes('Not regulated by the FCA. Not financial advice.') && x.text.includes('Not regulated by the FCA. Not financial advice.'), `4 email ${x.n}: company footer and FCA line, HTML and text`);
    ok(!/[—–]/.test(all), `4 email ${x.n}: no em or en dashes`);
    ok(!/\{\{|\}\}|places left|places are taken|countdown|hurry|last chance|only \d+ left/i.test(all), `4 email ${x.n}: no placeholder, no counter, no pressure wording`);
    ok(!/Lifetime licence/i.test(all) && /Founding Member|Pete/.test(all), `4 email ${x.n}: no "Lifetime licence" name`);
    ok(x.html.includes(`utm_source=email&amp;utm_medium=email&amp;utm_campaign=founding&amp;utm_content=e${x.n}`) && x.text.includes(`utm_content=e${x.n}`), `4 email ${x.n}: app link tagged e${x.n}`);
    ok(x.subject.length > 5 && x.subject.length <= 70 && x.text.length > 200 && /^Hi there,/m.test(x.text), `4 email ${x.n}: subject, body, greeting`);
    ok(E.isHeld(x.n) === (x.n === 3) && (x.n === 3) === /\[solicitor\]/.test(x.text), `4 email ${x.n}: held by the [solicitor] marker only for email 3 (held=${E.isHeld(x.n)})`);
  }
  const t3 = mails[2].text, t5 = mails[4].text, t1 = mails[0].text;
  ok((t3.match(/\[solicitor\]/g) || []).length === 3, '4 email 3 keeps the three [solicitor] markers from the draft');
  ok(t3.includes(money(VI_PLANS.founder.tester)) && t3.includes(money(VI_PLANS.founder.price)) && t3.includes('22 February 2027') && t3.includes('Founding Member'), '4 email 3: Founding Member, beta and after-beta price from VI_PLANS, the beta end date');
  const P = VI_PLANS;
  ok([P.vaulter_month.price, P.pioneer_month.price, P.pioneer_year.price, P.founder.price].every((v) => t5.includes(money(v))) && t5.includes('22 February 2027'), '4 email 5: the after-beta prices equal VI_PLANS and the date is 22 February 2027');
  ok(t3.includes(money(P.vaulter_month.tester)) && t3.includes(money(P.pioneer_month.tester)), '4 email 3: monthly beta prices equal VI_PLANS');
  ok(/30 days/.test(t1) && !/\d+ of the 100/.test(t5), '4 email 1 states the 30 free days; email 5 has no places-taken line');
  ok(JSON.stringify(E.PLAN_PRICES.beta) === JSON.stringify({ vaulter_month: P.vaulter_month.tester, vaulter_year: P.vaulter_year.tester, pioneer_month: P.pioneer_month.tester, pioneer_year: P.pioneer_year.tester, founder: P.founder.tester }), '4 PLAN_PRICES.beta equals VI_PLANS tester prices');
  ok(JSON.stringify(E.PLAN_PRICES.after) === JSON.stringify({ vaulter_month: P.vaulter_month.price, vaulter_year: P.vaulter_year.price, pioneer_month: P.pioneer_month.price, pioneer_year: P.pioneer_year.price, founder: P.founder.price }), '4 PLAN_PRICES.after equals VI_PLANS prices');

  // 5 handler
  const KEY = 'seq-key', PEPPER = 'pepper-test';
  const state = { claims: new Set(), released: [], rpcLog: [] };
  let cands = [m({ id: '11111111-1111-1111-1111-111111111111', email: 'c@example.com', confirmed_at: '2026-12-07T10:00:00Z' })];
  let claimResult = null;
  const client = { rpc: async (name, args) => {
    state.rpcLog.push(name);
    if (name === 'founding_sequence_candidates') return { data: cands, error: null };
    if (name === 'founding_sequence_claim') { if (claimResult === false) return { data: false, error: null }; const k = args.p_id + ':' + args.p_step; if (state.claims.has(k)) return { data: false, error: null }; state.claims.add(k); return { data: true, error: null }; }
    if (name === 'founding_sequence_release') { state.claims.delete(args.p_id + ':' + args.p_step); state.released.push(args.p_step); return { data: null, error: null }; }
    return { data: null, error: { message: 'unknown ' + name } };
  } };
  let handler = null; const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'svc', FOUNDING_SEQUENCE_KEY: KEY, PIN_PEPPER: PEPPER, FOUNDING_SEQUENCE_STEPS: '1,2,4,5', RESEND_API_KEY: 're_x' };
  const sent = []; let mailOk = true;
  const fetchStub = async (url, init) => { sent.push({ url: String(url), body: JSON.parse(init.body), headers: init.headers }); return mailOk ? new Response('{}', { status: 200 }) : new Response('{"message":"no"}', { status: 422 }); };
  const FIXED = Date.parse('2026-12-14T09:00:00Z');   // a Monday
  class FixedDate extends Date { constructor(...a) { if (a.length) super(...a); else super(FIXED); } static now() { return FIXED; } }
  const M = await load(FN + 'index.ts', { Date: FixedDate, Deno: { env: { get: (k) => env[k] }, serve: (h) => { handler = h; } }, __createClient: () => client, fetch: fetchStub });
  ok(typeof handler === 'function' && typeof M.run === 'function', '5 the function registers a handler and exports run');
  const BASE = 'https://x.supabase.co/functions/v1/founding-sequence';
  const call = (url, init = {}) => handler(new Request(url, init));
  let r = await call(BASE, { method: 'POST' }); ok(r.status === 401, '5 refused without the key');
  r = await call(BASE, { method: 'POST', headers: { 'x-sequence-key': 'wrong' } }); ok(r.status === 401, '5 refused with a wrong key');
  r = await call(BASE, { method: 'GET', headers: { 'x-sequence-key': KEY } }); ok(r.status === 405, '5 GET is refused');

  const NOWD = T('2026-12-07T11:00:00Z');
  const logged = []; const send = async (x) => { logged.push(x); return true; };
  let out = await M.run({ db: client, now: NOWD, dry: true, send, enabled: [1, 2, 4, 5], pepper: PEPPER });
  ok(out.dry === true && out.would_send.length === 1 && out.would_send[0].step === 1 && out.would_send[0].email === 'c***@example.com' && logged.length === 0 && state.claims.size === 0 && !state.rpcLog.includes('founding_sequence_claim'), '5 run dry: lists who would get which email (address masked), sends and records nothing');
  out = await M.run({ db: client, now: NOWD, dry: false, send, enabled: [1, 2, 4, 5], pepper: PEPPER });
  ok(out.sent === 1 && logged.length === 1 && logged[0].step === 1 && logged[0].to === 'c@example.com' && state.claims.size === 1, '5 real run sends email 1 once and records it');
  ok(/^https:\/\/vault-it\.co\/sign-up\/unsubscribe\?u=11111111-1111-1111-1111-111111111111&s=[0-9a-f]{32}$/.test(logged[0].unsubUrl) && logged[0].html.includes(logged[0].unsubUrl.replace(/&/g, '&amp;')), '5 the mail carries the signed unsubscribe link');
  out = await M.run({ db: client, now: NOWD, dry: false, send, enabled: [1, 2, 4, 5], pepper: PEPPER });
  ok(out.sent === 0 && out.skipped === 1 && logged.length === 1, '5 running the same moment again sends nothing (the log already has it)');
  state.claims.clear(); claimResult = false; out = await M.run({ db: client, now: NOWD, dry: false, send, enabled: [1], pepper: PEPPER }); claimResult = null;
  ok(out.sent === 0 && out.skipped === 1 && logged.length === 1, '5 a claim lost to another run, or to an unsubscribe, sends nothing');
  const failing = async () => false; state.claims.clear(); state.released.length = 0;
  out = await M.run({ db: client, now: NOWD, dry: false, send: failing, enabled: [1], pepper: PEPPER });
  ok(out.sent === 0 && out.failed === 1 && state.released.length === 1 && state.claims.size === 0, '5 a failed send releases the claim so the next run tries again');
  out = await M.run({ db: client, now: NOWD, dry: false, send, enabled: [], pepper: PEPPER });
  ok(out.sent === 0 && out.would_send === undefined && logged.length === 1, '5 no enabled steps: nothing sent');
  const held = await M.run({ db: client, now: T('2026-12-14T11:00:00Z'), dry: false, send, enabled: [3], pepper: PEPPER });
  ok(held.sent === 0, '5 even if step 3 is switched on, its [solicitor] markers keep it from being sent');

  // handler: configuration refusals and the real mail request
  r = await call(BASE + '?dry=1', { method: 'POST', headers: { 'x-sequence-key': KEY } }); let j = await r.json();
  ok(r.status === 200 && j.dry === true && Array.isArray(j.would_send) && sent.length === 0, '5 handler ?dry=1 answers 200 with a list and sends nothing');
  const saved = env.FOUNDING_SEQUENCE_STEPS; delete env.FOUNDING_SEQUENCE_STEPS;
  r = await call(BASE, { method: 'POST', headers: { 'x-sequence-key': KEY } }); ok(r.status === 500 && sent.length === 0, '5 live run with no FOUNDING_SEQUENCE_STEPS is refused (fails closed)');
  env.FOUNDING_SEQUENCE_STEPS = saved; const pep = env.PIN_PEPPER; delete env.PIN_PEPPER;
  r = await call(BASE, { method: 'POST', headers: { 'x-sequence-key': KEY } }); ok(r.status === 500 && sent.length === 0, '5 live run without the pepper (cannot sign unsubscribe links) is refused');
  env.PIN_PEPPER = pep; const rk = env.RESEND_API_KEY; delete env.RESEND_API_KEY;
  r = await call(BASE, { method: 'POST', headers: { 'x-sequence-key': KEY } }); ok(r.status === 500 && sent.length === 0, '5 live run without the mail key is refused');
  env.RESEND_API_KEY = rk;
  // real mail path through the adapter, with the handler's clock fixed at Monday 14 Dec 2026 09:00 UTC
  cands = [m({ id: '22222222-2222-2222-2222-222222222222', email: 'd@example.com', confirmed_at: '2026-12-14T08:00:00Z' })]; state.claims.clear(); sent.length = 0;
  r = await call(BASE, { method: 'POST', headers: { 'x-sequence-key': KEY } }); j = await r.json();
  const q1 = sent[0];
  ok(j.sent === 1 && q1 && q1.url === 'https://api.resend.com/emails' && q1.body.from.includes('hello@vault-it.co') && q1.body.to.length === 1 && q1.body.to[0] === 'd@example.com' && q1.body.reply_to === 'hello@vault-it.co', '5 handler: one mail through the adapter, from hello@vault-it.co, to the person only (' + JSON.stringify(j) + ')');
  ok(q1 && /^<https:\/\/vault-it\.co\/sign-up\/unsubscribe\?u=2222/.test(q1.body.headers['List-Unsubscribe']) && q1.body.headers['List-Unsubscribe-Post'] === 'List-Unsubscribe=One-Click', '5 handler: List-Unsubscribe and one-click headers');
  sent.length = 0; state.claims.clear(); env.MAIL_PROVIDER = 'lettermint'; env.LETTERMINT_API_TOKEN = 'lm_x'; delete env.RESEND_API_KEY;
  r = await call(BASE, { method: 'POST', headers: { 'x-sequence-key': KEY } }); j = await r.json();
  ok(j.sent === 1 && sent[0] && sent[0].url === 'https://api.lettermint.co/v1/send' && sent[0].headers['x-lettermint-token'] === 'lm_x', '5 handler: MAIL_PROVIDER=lettermint sends through Lettermint');

  // 6 unsubscribe link parity with waitlist-join
  const wj = fs.readFileSync(path.join(ROOT, 'supabase/functions/waitlist-join/index.ts'), 'utf8');
  const signSrc = wj.slice(wj.indexOf('async function sign('), wj.indexOf('function sameText'));
  const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  const theirs = new Function('crypto', 'PEPPER', 'hex', esbuild.transformSync(signSrc.replace('async function sign(id: string): Promise<string>', 'async function sign(id)'), { loader: 'js' }).code + '\nreturn sign;')(crypto, PEPPER, hex);
  const id = '33333333-3333-3333-3333-333333333333';
  const mine = await M.unsubscribeUrl(id, PEPPER, 'https://vault-it.co/');
  ok(mine === `https://vault-it.co/sign-up/unsubscribe?u=${id}&s=${await theirs(id)}`, '6 the unsubscribe link is signed exactly as waitlist-join signs it');

  // 7 the dry-run renderer
  const out7 = fs.mkdtempSync(path.join(os.tmpdir(), 'founding-'));
  const rr = cp.spawnSync('node', [path.join(ROOT, 'tools/render_founding_emails.js'), '--out', out7], { encoding: 'utf8' });
  const files = fs.existsSync(out7) ? fs.readdirSync(out7).sort() : [];
  ok(rr.status === 0 && JSON.stringify(files) === JSON.stringify([1, 2, 3, 4, 5].flatMap((n) => [`email-${n}.html`, `email-${n}.txt`])), '7 the renderer writes email-1 to email-5 as .html and .txt (' + files.join(',') + ')');
  const h3 = files.includes('email-3.html') ? fs.readFileSync(path.join(out7, 'email-3.html'), 'utf8') : '';
  ok(/\[solicitor\]/.test(h3) && /NOT SENDABLE|held/i.test(h3), '7 the preview of email 3 shows the [solicitor] markers and says it is held');
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL: crashed:', e && e.stack || e); process.exit(1); });
