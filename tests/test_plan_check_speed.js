// "Checking your plan" near immediate (owner, 29 Nov 2026: "issue we have the checking my plan page takes too long and may cause drop off. can we make
// this near immediate check"; picked "Fast and strict": nothing on the device opens the app, only the server's answer does; cut the wait instead.
// Target: under 1 second on 4G, from page load to the plan answer, for a returning signed-in user).
//
// A returning, signed-in account opens the app with simulated network latency and the REAL supabase-js 2.50.0 (the exact npm file, vendor/):
//   every request to Supabase (legpubblzgknxdtvsant.supabase.co)   120 ms   (one 4G round trip on a warm connection)
//   every request to an outside CDN (cdn.jsdelivr.net, Google Fonts) 250 ms   (a second origin: DNS, TLS and the request)
//   our own files besides the page (vendor/, served by the Worker)   120 ms   (one round trip on the page's own connection; the service worker
//                                                                              makes it 0 on a return visit, not counted here)
// Supabase answers as migrations 011, 016 and 017 do (the REST rows and the two RPCs, mocked at the network, so supabase-js does its real work).
// For each account it records the time from navigation start (performance.now()) to the plan answer (the card wall's state leaving 'unknown'):
//   paying      profile row is_pioneer = true                                   → 'on'
//   free        profile row not on a plan, vi_free_access free = true (list)    → 'on'
//   qr          a new account with no profile row, a QR code remembered in the tab, vi_start_qr_trial ok → 'on' (the trial)
// The server is pessimistic about races: vi_free_access answers what the server held when the request ARRIVED, and a claim counts only once its
// answer has been sent, so a free-access read sent alongside the claim does not see the new trial (the app must use the claim's own answer).
// Budget (chosen after the baseline, see the report): every account's answer in under VI_PLAN_BUDGET_MS (default 1000 ms), median of 3 runs.
// Also checked, for every account: the plans never show while the page loads; the beta honour (viQrAccount, _viQrStart) for the QR account ends up
// with the server's trial_started_at; a paying account never asks vi_free_access or claims; an answer about another account is dropped.
// Run: node tests/test_plan_check_speed.js        (VI_SPEED_REPORT=1 prints the request timeline)
const fs = require('fs'), path = require('path'), os = require('os');
const vi = require('./lib/vi');
vi.planStub(null);   // this test answers for the server itself
vi.realSupabase(true);   // and runs the real supabase-js (our own copy), as a user's browser does
const { chromium } = require('playwright');
const APP = process.env.VI_APP || vi.FILE_URL;
const BUDGET = +process.env.VI_PLAN_BUDGET_MS || 1000;
const Z = !!process.env.VI_SPEED_ZERO, SB_MS = Z ? 0 : 120, CDN_MS = Z ? 0 : 250, OWN_MS = Z ? 0 : 120, RUNS = +process.env.VI_SPEED_RUNS || 5;   // VI_SPEED_ZERO=1: no latency at all (what the page's own work costs on this machine)
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const LIB = fs.readFileSync(path.join(vi.ROOT, 'vendor', 'supabase-js-2.50.0.js'));
const UID = '22222222-2222-4222-8222-222222222222', OTHER = '33333333-3333-4333-8333-333333333333';
const EMAIL = 't@t.com';
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const NOW = Date.now();
const jwt = (uid) => b64u({ alg: 'HS256', typ: 'JWT' }) + '.' + b64u({ sub: uid, email: EMAIL, role: 'authenticated', aud: 'authenticated', exp: Math.floor(NOW / 1000) + 3600 }) + '.sig';
const USER = (uid, created) => ({ id: uid, aud: 'authenticated', role: 'authenticated', email: EMAIL, created_at: created, last_sign_in_at: created, app_metadata: { provider: 'email' }, user_metadata: {} });
const UNPAID = { is_pioneer: false, is_founder: false, plan: null, paid_until: null, is_beta: true, stripe_synced_at: null, tier: null, billing: null, pro_kept: false };
const PAID = { is_pioneer: true, is_founder: false, plan: 'yearly', paid_until: new Date(NOW + 300 * 864e5).toISOString(), is_beta: true, stripe_synced_at: new Date(NOW).toISOString(), tier: 'pioneer', billing: 'year', pro_kept: false };
const ACCOUNTS = {
  paying: { prof: PAID, free: false, created: new Date(NOW - 90 * 864e5).toISOString() },
  free:   { prof: UNPAID, free: true, created: new Date(NOW - 90 * 864e5).toISOString() },
  qr:     { prof: null, free: false, code: 'SPEEDQR1', created: new Date(NOW - 3600e3).toISOString() },   // a new account: no profile row yet
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'access-control-expose-headers': 'content-range' };
const json = (route, status, body) => route.fulfill({ status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) });

// the stand-in Supabase server, one per page
function server(acc, log, t0) {
  const st = { trial: null, claims: 0, free: 0, inflight: 0, lastAt: 0 };
  const h = async (route, req) => {
    const u = new URL(req.url()), m = req.method(), arrived = Date.now();
    const freeNow = st.trial ? { free: true, until: new Date(st.trial.ends).toISOString(), kind: 'trial', trial_started_at: new Date(st.trial.start).toISOString() }
      : { free: !!acc.free, until: null, kind: acc.free ? 'list' : null, trial_started_at: null };   // what the server holds as the request arrives
    const app = !!req.headers()['x-client-info'];   // supabase-js marks its own requests; the questions asked as the page starts are plain fetches
    log.push({ t: arrived - t0, what: m + ' ' + u.pathname.replace(/^\/(rest|auth|functions)\/v1/, '$1') + (app || m === 'OPTIONS' ? '' : ' (early)') });
    st.inflight++;
    try { return await answer(route, req, u, m, arrived, freeNow); } finally { st.inflight--; st.lastAt = Date.now(); }
  };
  const answer = async (route, req, u, m, arrived, freeNow) => {
    await wait(SB_MS);
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const p = u.pathname;
    if (p === '/rest/v1/profiles' && m === 'GET') {
      const sel = u.searchParams.get('select') || '';
      if (sel === 'stripe_synced_at') return json(route, 200, []);
      const one = /vnd\.pgrst\.object/.test(req.headers()['accept'] || '');
      if (!acc.prof) return one ? json(route, 406, { code: 'PGRST116', details: 'The result contains 0 rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' }) : json(route, 200, []);
      return json(route, 200, one ? acc.prof : [acc.prof]);
    }
    if (p === '/rest/v1/rpc/vi_free_access') { st.free++; return json(route, 200, [freeNow]); }
    if (p === '/rest/v1/rpc/vi_start_qr_trial') {
      st.claims++;
      let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (e) {}
      if (acc.code && body.p_code === acc.code && !st.trial && !(acc.prof && (acc.prof.is_pioneer || acc.prof.is_founder))) {
        const start = arrived, ends = start + 30 * 864e5;
        await route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify([{ ok: true, reason: 'ok', ends_at: new Date(ends).toISOString() }]) });
        st.trial = { start, ends }; return;   // counted once the answer has gone
      }
      return json(route, 200, [{ ok: false, reason: st.trial ? 'already' : (acc.prof && acc.prof.is_pioneer ? 'on_plan' : 'code'), ends_at: null }]);
    }
    if (p.startsWith('/rest/v1/rpc/')) return json(route, 200, null);
    if (p.startsWith('/rest/v1/')) return m === 'GET' ? json(route, 200, []) : json(route, 201, []);
    if (p === '/auth/v1/user') return json(route, 200, USER(UID, acc.created));
    if (p === '/auth/v1/token') return json(route, 200, { access_token: jwt(UID), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r2', user: USER(UID, acc.created) });
    if (p.startsWith('/functions/v1/')) return json(route, 200, {});
    return json(route, 404, { message: 'not here' });
  };
  h.st = st; return h;
}

const seed = (o) => {
  localStorage.setItem('vi-theme', 'dark'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1');
  localStorage.setItem('vi_session', JSON.stringify({ email: o.email, expiry: Date.now() + 1e10 })); localStorage.setItem('vi_last_email', o.last);
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: o.email, goal: '2', logins: 3 })); localStorage.setItem('vi_tour_done', 'done');
  localStorage.setItem('sb-legpubblzgknxdtvsant-auth-token', JSON.stringify(o.sess));
  if (o.code) sessionStorage.setItem('vi_qr_trial', o.code);
  // the plan answer: the first moment the card wall's state leaves 'unknown'; and every view the wall shows while the page loads
  window.__plan = { at: null, state: null, views: [] };
  const tick = () => {
    let s; try { s = window._viPlanState; } catch (e) {}
    if (s && s !== 'unknown' && window.__plan.at === null) { window.__plan.at = performance.now(); window.__plan.state = s; }
    const w = document.getElementById('plan-wall');
    if (w) { const v = (document.documentElement.classList.contains('vi-walled') ? 'walled:' : 'open:') + (w.getAttribute('data-state') || ''); if (window.__plan.views[window.__plan.views.length - 1] !== v) window.__plan.views.push(v); }
    if (window.__plan.at === null || performance.now() < 6000) setTimeout(tick, 2);
  };
  tick();
  document.addEventListener('DOMContentLoaded', () => { window.__plan.dcl = performance.now(); });
  window.addEventListener('load', () => { window.__plan.load = performance.now(); });
};

async function openAccount(b, name, opt) {
  opt = opt || {};
  const acc = ACCOUNTS[name], log = [], errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  let t0 = Date.now();
  const sb = server(acc, log, t0);
  await ctx.route('**/*', async (route, req) => {
    const u = new URL(req.url());
    if (u.hostname === 'legpubblzgknxdtvsant.supabase.co') return sb(route, req);
    if (u.hostname === '127.0.0.1' || u.protocol === 'file:') {
      if (/^\/vendor\//.test(u.pathname)) { log.push({ t: Date.now() - t0, what: 'OWN ' + u.pathname }); await wait(OWN_MS); }
      if (opt.csp && req.resourceType() === 'document') { const r = await route.fetch(); return route.fulfill({ response: r, headers: { ...r.headers(), 'content-security-policy': opt.csp } }); }   // the Worker's enforced policy
      return route.fallback();
    }
    if (u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
      log.push({ t: Date.now() - t0, what: 'CDN ' + u.hostname + u.pathname.slice(0, 50) });
      await wait(CDN_MS);
      if (/@supabase\/supabase-js@2\.50\.0\/dist\/umd\/supabase\.js$/.test(u.pathname)) return route.fulfill({ status: 200, headers: { 'content-type': 'application/javascript; charset=utf-8', 'access-control-allow-origin': '*' }, body: LIB });
      if (u.hostname === 'fonts.googleapis.com') return route.fulfill({ status: 200, headers: { 'content-type': 'text/css; charset=utf-8', 'access-control-allow-origin': '*' }, body: '' });
      return route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' });
    }
    return route.abort();   // never the real services
  });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) errs.push('CSP: ' + m.text().slice(0, 200)); }); p.on('dialog', (d) => d.dismiss().catch(() => {}));   // the account-switch question: "no"
  const exp = Math.floor(NOW / 1000) + (opt.expiresIn || 3600);
  await p.addInitScript(seed, { email: EMAIL, last: opt.lastEmail || EMAIL, code: acc.code || '', sess: { access_token: jwt(UID), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r1', user: USER(UID, acc.created) } });
  t0 = Date.now(); log.t0 = t0;
  await p.goto(APP, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.__plan && window.__plan.at !== null, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(400);
  for (let i = 0; i < 80 && (sb.st.inflight > 0 || Date.now() - sb.st.lastAt < 500); i++) await wait(100);   // let the rest of the start-up (and any background read) finish
  const r = await p.evaluate(() => ({ at: window.__plan.at, state: window.__plan.state, views: window.__plan.views.slice(), dcl: window.__plan.dcl, load: window.__plan.load,
    final: _viPlanState, qrStart: typeof _viQrStart === 'number' ? _viQrStart : null, qrAccount: typeof viQrAccount === 'function' ? viQrAccount() : null,
    mirror: localStorage.getItem('vi_free'), code: sessionStorage.getItem('vi_qr_trial'), walled: document.documentElement.classList.contains('vi-walled'),
    early: !!window.__viPlanEarly, via: window.__viPlanEarly && window.__viPlanEarly.via, fonts: [].some.call(document.querySelectorAll('link[href*="fonts.googleapis.com/css2"]'), (l) => l.rel === 'stylesheet' && !!l.sheet), fca: /Not regulated by the FCA\. Not financial advice\./.test(document.body.textContent) }));
  if (opt.probe) r.probe = await p.evaluate(opt.probe, { UID, OTHER }).catch((e) => ({ error: String(e) }));
  r.log = log; r.errs = errs; r.server = { trialStart: sb.st.trial ? sb.st.trial.start : null, claims: sb.st.claims, free: sb.st.free };
  r.beforeDcl = (re) => log.filter((x) => re.test(x.what) && x.t < r.dcl);   // node clock from just before navigation vs the page clock from navigation start: a node time is a little late if anything, so this errs strict
  await ctx.close();
  return r;
}
const early = (r, re) => r.log.filter((x) => re.test(x.what) && / \(early\)$/.test(x.what)).length;
const BUSY = process.env.VI_SPEED_STRICT ? false : os.loadavg()[0] > os.cpus().length * 1.5;   // another job is eating the CPU (VI_SPEED_STRICT=1 judges the budget anyway)
const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

(async () => {
  const b = await chromium.launch();
  const out = {}, after = {};
  for (const name of Object.keys(ACCOUNTS)) {
    if (process.env.VI_SPEED_ONLY === 'guards') break;   // the guarantees below only (for comparing builds)
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await openAccount(b, name));
    const times = runs.map((r) => r.at == null ? Infinity : Math.round(r.at)), gaps = runs.map((r) => r.at == null ? Infinity : Math.round(r.at - r.dcl));
    out[name] = median(times); after[name] = median(gaps);
    const last = runs[runs.length - 1];
    console.log('time: ' + name + ' plan answer at ' + times.join(' / ') + ' ms (median ' + out[name] + '); after DOMContentLoaded ' + gaps.join(' / ') + ' ms (median ' + after[name] + '); DOMContentLoaded ' + runs.map((r) => Math.round(r.dcl)).join(' / ') + ' ms');
    if (process.env.VI_SPEED_REPORT) console.log('      ' + last.log.map((x) => x.t + ' ' + x.what).join('\n      '));
    ok(runs.every((r) => r.state === 'on' && r.final === 'on' && !r.walled), name + ': the server says on a plan and the app opens (' + runs.map((r) => r.state + '/' + r.final).join(' ') + ')');
    ok(runs.every((r) => !r.views.some((v) => /plans/.test(v))), name + ': the plans never show while the page loads (' + last.views.join(' ') + ')');
    ok(runs.every((r) => !r.errs.length), name + ': no page errors' + (last.errs.length ? ': ' + last.errs.join(' | ') : ''));
    ok(last.fca, name + ': the FCA line is on the page');
    ok(runs.every((r) => r.fonts), name + ': the Google Fonts stylesheet (no longer holding up the page) is applied once it arrives');
    const lead = median(runs.map((r) => { const x = r.log.find((y) => /GET rest\/profiles \(early\)/.test(y.what)); return x ? Math.round(x.t - r.dcl) : Infinity; }));   // node time is a little late, if anything
    ok(lead < 0, name + ': the plan question leaves while the page is still loading (median ' + (-lead) + ' ms before DOMContentLoaded)');
    if (BUSY) console.log('note: ' + name + ': the 1 s budget is not judged on a saturated machine (load ' + os.loadavg()[0].toFixed(1) + ' on ' + os.cpus().length + ' cores): the page alone took ' + median(runs.map((r) => Math.round(r.dcl))) + ' ms to DOMContentLoaded');
    else ok(out[name] < BUDGET, name + ': the plan answer arrives within ' + BUDGET + ' ms of navigation (median ' + out[name] + ' ms)');
    ok(after[name] < 500, name + ': the plan answer is ready as the page itself is: under 500 ms after DOMContentLoaded (median ' + after[name] + ' ms)');
    if (name === 'paying') ok(runs.every((r) => !r.log.some((x) => /vi_free_access|vi_start_qr_trial/.test(x.what)) && r.mirror === null), 'paying: vi_free_access and the QR claim are never asked, nothing free mirrored');
    ok(runs.every((r) => early(r, /GET rest\/profiles/) === 1 && (name === 'paying' ? early(r, /vi_free_access|vi_start_qr_trial/) === 0 : early(r, /vi_free_access/) === 1) && early(r, /vi_start_qr_trial/) === (name === 'qr' ? 1 : 0)),
      name + ': the answer came from the questions asked as the page started (profile' + (name === 'paying' ? '' : ', then vi_free_access' + (name === 'qr' ? ' and the claim' : '')) + ', once each)');
    if (name === 'free') ok(runs.every((r) => r.mirror && JSON.parse(r.mirror).u === UID), 'free: the free access is mirrored for this account');
    if (name === 'qr') {
      ok(runs.every((r) => r.log.filter((x) => /vi_start_qr_trial/.test(x.what)).length === 1), 'qr: the claim is asked once (' + runs.map((r) => r.log.filter((x) => /vi_start_qr_trial/.test(x.what)).length).join(',') + ')');
      ok(runs.every((r) => { const c = r.log.find((x) => /vi_start_qr_trial/.test(x.what)), f = r.log.find((x) => /vi_free_access/.test(x.what)); return c && f && c.t <= f.t && f.t - c.t < 60; }), 'qr: the claim and vi_free_access go out together (claim first)');
      ok(runs.every((r) => r.qrAccount === true && r.code === null), 'qr: a QR account (no-trial links), the code used up');
      ok(runs.every((r) => { const m = r.mirror && JSON.parse(r.mirror); return m && m.k === 'trial' && Date.parse(m.until) === r.server.trialStart + 30 * 864e5; }), 'qr: the trial is mirrored for labels with the server\'s end date (' + last.mirror + ')');
      // the beta honour comes from the server's trial_started_at: once the start-up has settled, _viQrStart is the server's own start
      ok(runs.every((r) => r.qrStart === r.server.trialStart), 'qr: the beta honour start is the server\'s trial_started_at (' + runs.map((r) => r.qrStart + '=' + r.server.trialStart).join(' ') + ')');
    }
  }
  // the guarantees around the early question
  {
    const r = await openAccount(b, 'paying', { probe: ({ UID, OTHER }) => {
      const was = _viPlanState; viPlanReset(); viPlanAnswer(OTHER, { row: { is_pioneer: true } }); const other = _viPlanState;   // an answer about another account
      const E0 = window.__viPlanEarly; window.__viPlanEarly = { uid: UID, url: _SUPA_URL, cols: VI_PAID_COLS, used: {}, profile: Promise.resolve({ status: 200, body: [] }) };
      const wrong = _viEarlyTake('profile', OTHER), right = _viEarlyTake('profile', UID), again = _viEarlyTake('profile', UID);
      window.__viPlanEarly = { uid: UID, url: _SUPA_URL, cols: 'is_pioneer', used: {}, profile: Promise.resolve({ status: 200, body: [] }) }; const cols = _viEarlyTake('profile', UID);
      window.__viPlanEarly = E0; viPlanAnswer(UID, { row: { is_pioneer: true } });
      return { was, other, wrong: wrong === null, right: !!right, again: again === null, cols: cols === null, back: _viPlanState };
    } });
    const q = r.probe || {};
    ok(q.was === 'on' && q.other === 'unknown' && q.back === 'on', 'an answer about another account is dropped: nothing opens on it (' + JSON.stringify(q) + ')');
    ok(q.wrong && q.right && q.again && q.cols, 'an early answer is taken once, for its own account and columns only (' + JSON.stringify(q) + ')');
  }
  {   // under the Worker's enforced Content-Security-Policy: the early worker (blob:), its requests and the fonts stylesheet's swap are all allowed
    const { default: worker } = await import('../worker/index.mjs');
    const csp = (await worker.fetch(new Request('https://app.vault-it.co/'), { ASSETS: { fetch: async () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }) } })).headers.get('Content-Security-Policy');
    const r = await openAccount(b, 'qr', { csp });
    ok(!!csp && !r.errs.length && r.state === 'on' && r.via === 'worker', 'under the enforced CSP: no violation, no page error, the early questions ran in the background worker, the plan answer arrives (' + r.via + ' ' + r.errs.join(' | ') + ')');
    ok(early(r, /GET rest\/profiles/) === 1 && early(r, /vi_start_qr_trial/) === 1 && early(r, /vi_free_access/) === 1 && r.fonts, 'under the enforced CSP: the questions asked as the page starts still go out, and the fonts stylesheet applies');
  }
  {
    const r = await openAccount(b, 'paying', { lastEmail: 'someone-else@t.com' });
    ok(!r.early && r.beforeDcl(/rest\//).length === 0, 'the device last held another account (the account-switch question): nothing is asked before the app and its question (' + r.final + ')');
  }
  {
    const r = await openAccount(b, 'paying', { expiresIn: 30 });
    ok(!r.early && r.beforeDcl(/rest\//).length === 0, 'a sign-in about to run out is renewed by supabase-js first: nothing is asked early with it');
    ok(r.final === 'on' && r.log.some((x) => /auth\/token/.test(x.what)), 'and the renewed sign-in then gets the plan answer (' + r.final + ')');
  }
  await b.close();
  console.log('summary: plan answer (median of ' + RUNS + ') paying ' + out.paying + ' ms, free ' + out.free + ' ms, qr ' + out.qr + ' ms (budget ' + BUDGET + ' ms); after DOMContentLoaded paying ' + after.paying + ', free ' + after.free + ', qr ' + after.qr + ' ms');
  console.log(fails ? 'FAILURES ' + fails : 'all ok');
  process.exit(fails ? 1 : 0);
})();
