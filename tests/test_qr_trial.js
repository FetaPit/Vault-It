// The QR-only 30-day trial with no card (owner, 28 Nov 2026: "make sure that the trial QR code links to a updated onboarding to the app with
// obviously a blank profile for the user to fill in, and then they are only prompted to put in their credit card details at the end of the
// 30 days. But keeping the existing gated paywalled sign up process that's in place."; picked: QR-only, straight to sign-up with a small
// "30 days free, no card" banner, day 31 the card wall with data kept, the beta price if the trial started before 22 Feb 2027, a gentle
// countdown, never ask twice). Migration 017 (tests/test_017.mjs) is the server; here a stand-in Supabase answers vi_start_qr_trial and
// vi_free_access as 017 does. Stand-in codes only.
//   1  ?trial=<code> on the sign-in card: the banner "30 days free, no card needed.", the code leaves the address bar, the sample is not
//      loaded (a blank profile); without a code, or with a code that is not a code, nothing changes (the sample still loads)
//   2  a new account signs in with a good code: the claim is asked once, before the plan answer; the welcome questions first with no sample
//      data, then the app, never the plans; "Free trial: 30 days left" on Overview and in Settings; the next visit does not claim again
//   3  a refused code meets the card wall with one plain line; an account on a plan is never claimed for; a server without 017 shows the
//      plain wall and keeps the code for the next check
//   4  the countdown: London calendar days to the end date (hand-worked below), "1 day left", "ends today", nothing for a bad date
//   5  day 31: the wall, "Your free trial has ended. Your figures are kept.", the figures intact and Download my data works
//   6  after launch, a trial that started before 22 Feb 2027 00:00 UTC keeps the beta prices and beta links; one that started at that moment
//      does not; a device-side copy cannot grant it (it comes from the server's trial_started_at only)
//   8  (29 Nov 2026, v0.96 part D2: "No-trial links": the QR user's first charge must land on day 31, not about day 61, because the normal links carry
//      Stripe's own 30-day trial on top of the QR month) a QR account never gets a link with a Stripe trial, on the wall after the trial and when it
//      chooses a plan during it: Vaulter monthly monthly_tester, Vaulter yearly vaulter_year_beta_now, Pioneer monthly pioneer_month_beta_now, Pioneer
//      yearly annual, Lifetime unchanged. The card line, the terms and the lead say it is charged at checkout. A QR account not on beta prices (never
//      expected: every QR trial starts before 22 Feb 2027) gets no link for a subscription (Coming soon), never a second trial. Everyone else is unchanged.
//      Hand-worked: a QR user whose trial started 1 Dec 2026 is charged at checkout on day 31, 31 Dec 2026 (Vaulter yearly £39.99 on
//      vaulter_year_beta_now, no trial); on vaulter_year_beta (30-day trial) the first charge would be 30 Jan 2027, day 61.
//   7  everyone else is unchanged: a new account with no code meets the questions, then the card wall, and no claim is asked
//   9  (29 Nov 2026, v0.96, found by QC) the welcome's first screen no longer tells a QR account its card is taken and first charged on day 31: it reads
//      "Two quick screens, then your plan. 30 days free, no card needed. On day 31 you choose a plan; your figures are kept." for a QR account (the server's
//      trial_started_at), and, before the server has answered, for a tab that arrived with a QR code (display only: nothing is granted from the device). A refused
//      code, a copy of the trial mirror on the device, and every other account keep the card-at-checkout line exactly.
// Run: node tests/test_qr_trial.js
const vi = require('./lib/vi');
vi.planStub(null);                // this test answers for the server itself
const fs = require('fs');
const { chromium } = require('playwright');
const APP = process.env.VI_APP || vi.FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const UID = '11111111-1111-4111-8111-111111111111', DAY = 864e5;
const UNPAID = { is_pioneer: false, is_founder: false, plan: null, paid_until: null, is_beta: true, stripe_synced_at: null, tier: null, billing: null, pro_kept: false };
const PAID = { is_pioneer: true, is_founder: false, plan: 'yearly', paid_until: new Date(Date.now() + 300 * DAY).toISOString(), is_beta: true, stripe_synced_at: new Date().toISOString(), tier: 'pioneer', billing: 'year', pro_kept: false };
// the stand-in server. Its settings live in localStorage (t_cfg, t_trial) so they survive the reload a sign-in causes; t_now moves the clock.
const MOCK = `(() => {
  const cfg = JSON.parse(localStorage.getItem('t_cfg') || '{}');
  if (cfg.now) { const RD = Date, OFF = cfg.now - RD.now(); class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + OFF); } static now() { return RD.now() + OFF; } } window.Date = FD; }
  window.__rpc = JSON.parse(sessionStorage.getItem('t_rpc') || '[]'); window.__states = [];
  window.__sess = cfg.signedIn ? { user: { id: '${UID}', email: 't@t.com', created_at: new Date().toISOString() } } : null;
  const prof = cfg.prof === undefined ? ${JSON.stringify(UNPAID)} : cfg.prof;
  const answer = (t, cols) => {
    if (t === 'profiles' && cols !== 'stripe_synced_at' && cols !== '*') return prof ? { data: prof, error: null } : { data: null, error: { code: 'PGRST116', message: 'no rows' } };
    if (t === 'profiles') return { data: cols === '*' ? prof : [], error: null };
    return { data: [], error: null };
  };
  const qb = (t) => { const q = { cols: '', select(c) { this.cols = c || ''; return this; }, eq() { return this; }, limit() { return this; }, order() { return this; }, single() { return this; }, maybeSingle() { return this; },
    upsert() { return Promise.resolve({ error: null }); }, delete() { return this; },
    then(res, rej) { return Promise.resolve(answer(t, this.cols)).then(res, rej); } }; return q; };
  const rpc = async (fn, args) => {
    window.__rpc.push(fn + (args && args.p_code ? ':' + args.p_code : '')); sessionStorage.setItem('t_rpc', JSON.stringify(window.__rpc));
    await new Promise((r) => setTimeout(r, 250));   // a real round trip
    const c = JSON.parse(localStorage.getItem('t_cfg') || '{}'), tr = JSON.parse(localStorage.getItem('t_trial') || 'null'), now = Date.now(), iso = (t) => new Date(t).toISOString();
    if (fn === 'vi_start_qr_trial') {
      if (c.claim === 'missing') return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.vi_start_qr_trial(p_code) in the schema cache' } };
      if (c.claim === 'ok' && !tr) { localStorage.setItem('t_trial', JSON.stringify({ start: now, ends: now + 30 * ${DAY} })); return { data: [{ ok: true, reason: 'ok', ends_at: iso(now + 30 * ${DAY}) }], error: null }; }
      return { data: [{ ok: false, reason: tr ? 'already' : (c.claim || 'code'), ends_at: null }], error: null };
    }
    if (fn === 'vi_free_access') {
      if (tr && tr.ends > now) return { data: [{ free: true, until: iso(tr.ends), kind: 'trial', trial_started_at: iso(tr.start) }], error: null };
      return { data: [{ free: false, until: null, kind: null, trial_started_at: tr ? iso(tr.start) : null }], error: null };
    }
    return { data: [], error: null };
  };
  Object.defineProperty(window, 'supabase', { configurable: true, get() { return { createClient: () => ({
    auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), getSession: async () => ({ data: { session: window.__sess } }), signOut: async () => ({}), refreshSession: async () => ({ data: { session: window.__sess } }), verifyOtp: async () => ({ error: { message: 'x' } }), signInWithOtp: async () => ({ error: null }) },
    functions: { invoke: async () => ({ data: null, error: { message: 'n/a' } }) }, rpc, from: qb }) }; }, set() {} });
  document.addEventListener('DOMContentLoaded', () => { const w = document.getElementById('plan-wall'); if (!w) return;
    const rec = () => window.__states.push((document.documentElement.classList.contains('vi-walled') ? 'walled:' : 'open:') + (w.getAttribute('data-state') || ''));
    new MutationObserver(rec).observe(w, { attributes: true, attributeFilter: ['data-state'] }); new MutationObserver(rec).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); });
})();`;
// as _createSession leaves the device after a sign-in: a session, the address, and a profile with the address only (a new account).
// Used twice: inside the page after the QR visit (then a reload, as the sign-in does), and as a first-load seed (once per tab) elsewhere.
const signInFn = (o) => {
  if (o.once) { if (sessionStorage.getItem('t_seeded')) return; sessionStorage.setItem('t_seeded', '1'); }
  localStorage.setItem('t_cfg', JSON.stringify(Object.assign({ signedIn: true }, o.cfg || {})));
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e11 })); localStorage.setItem('vi_last_email', 't@t.com');
  localStorage.setItem('vi_user', JSON.stringify(o.onboarded ? { name: 'T', email: 't@t.com', goal: '2', logins: 3 } : { email: 't@t.com' }));
  localStorage.setItem('vi-theme', o.theme || 'dark'); localStorage.setItem('vi_tester_note', '1'); if (o.onboarded) localStorage.setItem('vi_tour_done', 'done');
  if (o.trial) localStorage.setItem('t_trial', JSON.stringify(o.trial));
  Object.keys(o.figs || {}).forEach((k) => localStorage.setItem(k, JSON.stringify(o.figs[k])));
};
const signIn = (p, o) => p.evaluate(signInFn, o);
const look = (p) => p.evaluate(() => {
  const wall = document.getElementById('plan-wall'), shown = (el) => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && el.getClientRects().length > 0;
  const t = (id) => { const e = document.getElementById(id); return shown(e) ? e.textContent.trim() : null; };
  const u = JSON.parse(localStorage.getItem('vi_user') || 'null'), ov = JSON.parse(localStorage.getItem('pos_ov1') || 'null');
  return { walled: document.documentElement.classList.contains('vi-walled'), state: wall ? wall.getAttribute('data-state') : null, planState: _viPlanState,
    welcome: shown(document.getElementById('welcome-overlay')), login: shown(document.getElementById('login-overlay')), tab: shown(document.querySelector('.tab-panel.active')),
    banner: t('auth-qr-trial'), ovLine: t('ov-qr-trial'), wallNote: t('wall-qr-note'), keep: t('wall-keep'), search: location.search, code: sessionStorage.getItem('vi_qr_trial'),
    rpc: window.__rpc.slice(), states: window.__states.slice(), demo: localStorage.getItem('vi_demo_mode'), userName: u && u.name || null,
    income: ((ov && ov.income) || []).map((r) => r.name).join(), paid: viPaid(), mirror: localStorage.getItem('vi_free'),
    sub: ((document.getElementById('wz-offer-sub') || {}).textContent || '').replace(/\s+/g, ' ').trim(), subShown: shown(document.getElementById('wz-offer-sub')),
    fca: /Not regulated by the FCA\. Not financial advice\./.test(document.body.innerText) };
});
const settingsLine = (p) => p.evaluate(() => { showSettings(); const l = document.getElementById('set-plan-line'); const t = l ? l.textContent : ''; closeSettings(); return t; });
const WELCOME_QR = 'Two quick screens, then your plan. 30 days free, no card needed. On day 31 you choose a plan; your figures are kept.';
const WELCOME_STD = 'Two quick screens, then your plan. Monthly and yearly: your card is taken at checkout and first charged on day 31. Cancel any time online before day 31 for no charge.';
const londonDay = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
const longDate = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });
const welcomeThrough = async (p) => {
  await p.click('#w-opts .welcome-opt[data-val="2"]'); await p.click('#wz-s1 .welcome-cta'); await p.waitForTimeout(250);
  await p.click('#wz-s2 .wz-skip'); await p.waitForTimeout(250); await p.click('#w-finish'); await p.waitForTimeout(1800);
};

(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctxOpen = async (w, seed) => {   // seed: signed in already on the first load (signInFn, once per tab)
    const ctx = await b.newContext({ viewport: { width: w || 1100, height: (w || 1100) < 700 ? 844 : 900 }, acceptDownloads: true });
    await ctx.route(/supabase-js|supabase\.co|googleapis|gstatic|cloudflare|jsdelivr|unpkg/, (r) => r.abort());   // never the real services
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    if (seed) await p.addInitScript(signInFn, Object.assign({ once: true }, seed));
    await p.addInitScript(MOCK);
    return p;
  };
  const go = async (p, q, wait) => { try { await p.goto(APP + (q || '')); } catch (e) { if (!/interrupted|ERR_ABORTED/.test(e.message)) throw e; } await p.waitForTimeout(wait || 2500); };
  const reload = async (p, wait) => { try { await p.reload(); } catch (e) { if (!/interrupted|ERR_ABORTED/.test(e.message)) throw e; } await p.waitForTimeout(wait || 3000); };

  // ── 1 and 2: the QR visit, then a new account ──
  for (const w of [390, 1100]) {
    const T = w + ': ';
    let p = await ctxOpen(w);
    await go(p, '?trial=TESTQR1');
    let s = await look(p);
    ok(s.login && s.banner === '30 days free, no card needed.', T + '1 the sign-in card shows "30 days free, no card needed." (' + s.banner + ')');
    ok(s.search === '' && s.code === 'TESTQR1', T + '1 the code leaves the address bar and is remembered for the sign-up (' + JSON.stringify([s.search, s.code]) + ')');
    ok(s.demo !== 'true' && s.userName === null && s.income === '', T + '1 the sample is not loaded behind the sign-in: a blank profile (' + JSON.stringify([s.demo, s.userName, s.income]) + ')');
    ok(s.fca, T + '1 the FCA line stays visible');
    ok(s.sub === WELCOME_QR, T + '9 before any server answer, the remembered QR code gives the welcome line "30 days free, no card needed..." (' + s.sub + ')');
    // the sign-in (email code or Google) leaves a session: the page then asks the server
    await signIn(p, { cfg: { claim: 'ok', prof: null } });   // a brand-new account: no profile row yet
    await reload(p);
    s = await look(p);
    const claims = s.rpc.filter((f) => /^vi_start_qr_trial/.test(f));
    ok(claims.length === 1 && claims[0] === 'vi_start_qr_trial:TESTQR1', T + '2 the claim is asked once, with the remembered code (' + s.rpc.join(',') + ')');
    ok(s.rpc.indexOf('vi_start_qr_trial:TESTQR1') >= 0 && s.rpc.indexOf('vi_start_qr_trial:TESTQR1') < s.rpc.indexOf('vi_free_access'), T + '2 the claim comes before the plan answer, so the wall never shows first');
    ok(s.welcome && !s.walled && s.code === null, T + '2 the welcome questions come first, no wall, the code is used up (' + JSON.stringify([s.welcome, s.walled, s.code]) + ')');
    ok(s.demo !== 'true' && s.userName === null && s.income === '', T + '2 a blank profile: no sample name or figures (' + JSON.stringify([s.demo, s.userName, s.income]) + ')');
    ok(s.subShown && s.sub === WELCOME_QR && !/first charged|taken at checkout|Cancel before/.test(s.sub), T + '9 the server says QR account: the welcome line on screen says no card, a plan on day 31, figures kept (' + s.sub + ')');
    await welcomeThrough(p);
    s = await look(p);
    ok(!s.walled && !s.welcome && s.planState === 'on' && !s.states.some((x) => /plans/.test(x)), T + '2 after the questions the app opens, never the plans (' + s.states.join(' ') + ')');
    ok(s.ovLine === 'Free trial: 30 days left', T + '2 Overview: "Free trial: 30 days left" (' + s.ovLine + ')');
    ok(s.paid === false && JSON.parse(s.mirror || '{}').k === 'trial', T + '2 not paid in Stripe terms; the trial is mirrored for labels only');
    const end = JSON.parse(await p.evaluate(() => localStorage.getItem('t_trial'))).ends;
    const line = await settingsLine(p);
    ok(line === 'Free trial: 30 days left. It ends on ' + longDate(end) + '.', T + '2 Settings: "' + line + '"');
    if (w === 1100) {
      await reload(p);
      s = await look(p);
      ok(!s.rpc.slice(s.rpc.lastIndexOf('vi_start_qr_trial:TESTQR1') + 1).some((f) => /^vi_start_qr_trial/.test(f)) && !s.walled && s.planState === 'on', '2 the next visit does not claim again and opens on the trial (' + s.rpc.join(',') + ')');
    }
    await p.context().close();
  }
  // no code, or a code that is not a code
  for (const [q, why] of [['', 'no code'], ['?trial=%3Cb%3Ex', 'markup'], ['?trial=ab', 'too short']]) {
    const p = await ctxOpen();
    await go(p, q);
    const s = await look(p);
    ok(s.login && s.banner === null && s.code === null && s.demo === 'true', '1 ' + why + ': no banner, nothing remembered, the sample loads as before (' + JSON.stringify([s.banner, s.code, s.demo]) + ')');
    if (q) ok(!/trial=/.test(s.search), '1 ' + why + ': the address is cleaned too');
    ok(s.sub === WELCOME_STD, '9 ' + why + ': the welcome line is the card-at-checkout line, exactly (' + s.sub + ')');
    await p.context().close();
  }

  // ── 3 refusals ──
  for (const [claim, want] of [['code', 'This trial link has ended or was already used.'], ['not_new', 'This free trial link is for new accounts.']]) {
    const p = await ctxOpen(undefined, { onboarded: true, cfg: { claim } });
    await go(p, '?trial=TESTQR1');
    const s = await look(p);
    ok(s.walled && s.state === 'plans' && s.wallNote === want, '3 ' + claim + ': the card wall with "' + want + '" (' + JSON.stringify([s.state, s.wallNote]) + ')');
    ok(s.rpc.filter((f) => /^vi_start_qr_trial/.test(f)).length === 1 && s.code === null && s.mirror === null, '3 ' + claim + ': asked once, the code dropped, nothing free mirrored');
    ok(s.sub === WELCOME_STD, '9 ' + claim + ': a refused code puts the card-at-checkout line back (' + s.sub + ')');
    await p.context().close();
  }
  {
    let p = await ctxOpen(undefined, { onboarded: true, cfg: { claim: 'ok', prof: PAID } });
    await go(p, '?trial=TESTQR1');
    let s = await look(p);
    ok(!s.walled && s.planState === 'on' && !s.rpc.some((f) => /^vi_start_qr_trial/.test(f)) && s.code === null && s.wallNote === null, '3 an account on a plan: no claim, the code dropped, the app as usual (' + s.rpc.join(',') + ')');
    await p.context().close();
    p = await ctxOpen(undefined, { onboarded: true, cfg: { claim: 'missing' } }); const n0 = errs.length;
    await go(p, '?trial=TESTQR1');
    s = await look(p);
    ok(s.walled && s.state === 'plans' && s.wallNote === null && s.code === 'TESTQR1', '3 a server without migration 017: the plain card wall, the code kept for the next check (' + JSON.stringify([s.state, s.wallNote, s.code]) + ')');
    ok(errs.length === n0, '3 and no page errors');
    await p.context().close();
  }

  // ── 4 the countdown ──
  {
    const p = await ctxOpen(undefined, { onboarded: true, cfg: {} });
    // Hand-worked (London calendar days from today to the end date): a trial from 29 Nov 2026 10:00 UTC ends 29 Dec 2026 10:00 UTC.
    //   on 17 Dec 09:00 UTC (London 09:00 GMT): 29 Dec − 17 Dec = 12 days → "Free trial: 12 days left"
    //   on 29 Nov 10:00 UTC, the moment it starts: 30 → "30 days left";  on 28 Dec 23:30 UTC: 1 → "1 day left"
    //   on 29 Dec 09:59 UTC: 0 → "Free trial: ends today" (at 10:00 the server says it is over and the wall shows)
    //   summer time: an end at 10 Apr 2027 23:30 UTC is 11 Apr 00:30 in London, so on 10 Apr 12:00 UTC: 1 day
    await go(p, '', 1500);
    const H = await p.evaluate(() => {
      const E = '2026-12-29T10:00:00Z', at = (s) => Date.parse(s);
      return { a: viQrDaysLeft(E, at('2026-12-17T09:00:00Z')), b: viQrDaysLeft(E, at('2026-11-29T10:00:00Z')), c: viQrDaysLeft(E, at('2026-12-28T23:30:00Z')), d: viQrDaysLeft(E, at('2026-12-29T09:59:00Z')),
        e: viQrDaysLeft('2027-04-10T23:30:00Z', at('2027-04-10T12:00:00Z')), f: viQrDaysLeft('not a date', at('2026-12-17T09:00:00Z')), g: viQrDaysLeft(E, NaN), h: viQrDaysLeft(null, Date.now()),
        l12: viQrTrialText(12), l1: viQrTrialText(1), l0: viQrTrialText(0), ln: viQrTrialText(null) };
    });
    ok(H.a === 12 && H.b === 30 && H.c === 1 && H.d === 0 && H.e === 1, '4 the hand-worked days: 12, 30, 1, 0, and 1 across summer time (' + JSON.stringify([H.a, H.b, H.c, H.d, H.e]) + ')');
    ok(H.f === null && H.g === null && H.h === null, '4 a bad date, a bad clock or no date gives no number (' + JSON.stringify([H.f, H.g, H.h]) + ')');
    ok(H.l12 === 'Free trial: 12 days left' && H.l1 === 'Free trial: 1 day left' && H.l0 === 'Free trial: ends today' && H.ln === 'Free trial', '4 the wording: "' + [H.l12, H.l1, H.l0, H.ln].join('" · "') + '"');
    await p.context().close();
    // on screen, 12 days before the end (noon UTC on the London date 12 days from today)
    const today = londonDay(Date.now()), endT = Date.parse(today + 'T12:00:00Z') + 12 * DAY;
    const q = await ctxOpen(390, { onboarded: true, trial: { start: endT - 30 * DAY, ends: endT } });
    await go(q, '');
    const s = await look(q), line = await settingsLine(q);
    ok(!s.walled && s.ovLine === 'Free trial: 12 days left' && line === 'Free trial: 12 days left. It ends on ' + longDate(endT) + '.', '4 on screen: "' + s.ovLine + '" and "' + line + '"');
    await q.context().close();
  }

  // ── 5 day 31 ──
  {
    const FIGS = { pos_ov1: { income: [{ id: 1, name: 'Wages', amount: 1900 }], expenses: [{ id: 2, name: 'Rent', amount: 800 }] } };
    const p = await ctxOpen(undefined, { onboarded: true, figs: FIGS, trial: { start: Date.now() - 29.5 * DAY, ends: Date.now() + 0.5 * DAY } });
    await go(p, '');
    let s = await look(p);
    ok(!s.walled && (s.ovLine === 'Free trial: ends today' || s.ovLine === 'Free trial: 1 day left'), '5 the last day: open, "' + s.ovLine + '"');
    await p.evaluate(async () => { const t = JSON.parse(localStorage.getItem('t_trial')); t.ends = Date.now() - 1000; localStorage.setItem('t_trial', JSON.stringify(t)); await viPlanCheck(); });
    await p.waitForTimeout(400);
    s = await look(p);
    ok(s.walled && s.state === 'plans' && s.wallNote === 'Your free trial has ended. Your figures are kept.', '5 the end passes: the card wall, "' + s.wallNote + '"');
    ok(s.income === 'Wages' && s.mirror === null && s.ovLine === null, '5 the figures are kept on the device; the countdown is gone (' + s.income + ')');
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.click('#wall-export')]);
    const bundle = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    ok(bundle.onThisDevice && bundle.onThisDevice.pos_ov1 && bundle.onThisDevice.pos_ov1.income[0].name === 'Wages', '5 Download my data hands the figures over from the wall');
    ok(s.fca, '5 the FCA line stays visible on the wall');
    await p.context().close();
  }

  // ── 6 the beta price honour, after launch (the clock moved to 12 Mar 2027) ──
  const AFTER = Date.parse('2027-03-12T10:00:00Z'), LAUNCH = Date.parse('2027-02-22T00:00:00Z');
  const NT = { vm: 'https://buy.stripe.com/aFacMZa1odjj1iB3CC2VG09', vy: 'https://buy.stripe.com/7sYcMZehE2EF5yR6OO2VG0m', pm: 'https://buy.stripe.com/bJebIVa1obbb2mF2yy2VG0n', py: 'https://buy.stripe.com/dRm3cp6Pccff2mFa102VG02' };
  const prices = (p) => p.evaluate(() => ({ open: VI_BETA_OPEN, honour: viBetaHonour(), vm: viPlanPrice('vaulter_month'), py: viPlanPrice('pioneer_year'), vmLink: viPlanLink('vaulter_month'), pyLink: viPlanLink('pioneer_year'), vyLink: viPlanLink('vaulter_year'), pmLink: viPlanLink('pioneer_month'), foLink: viPlanLink('founder'), foAfter: VI_STRIPE_LINKS.founder_after_beta,
    terms: viPlanTerms('vaulter_year'), trials: ['vaulter_month', 'vaulter_year', 'pioneer_month', 'pioneer_year'].map((k) => viPlanTrial(k)),
    card: (() => { const c = document.querySelector('#plan-wall .wall-plan[data-tier-card="vaulter"] [data-wall-price]'); return c ? c.textContent : ''; })() }));
  for (const [start, want, label] of [[Date.parse('2027-02-10T10:00:00Z'), true, 'started 10 Feb 2027'], [LAUNCH - 1000, true, 'started 21 Feb 2027 23:59:59 UTC'], [LAUNCH, false, 'started 22 Feb 2027 00:00 UTC, at launch']]) {
    const p = await ctxOpen(undefined, { onboarded: true, cfg: { now: AFTER }, trial: { start, ends: AFTER - 3600e3 } }); await go(p, '');
    await p.evaluate(() => viWallBilling('month')); const s = await look(p), x = await prices(p);
    ok(x.open === false && s.walled && s.state === 'plans', '6 ' + label + ': after launch, the trial over, the card wall');
    if (want) {
      ok(x.honour && x.vm === '£3.99' && x.py === '£49.99' && /£3\.99/.test(x.card) && /£5\.99/.test(x.card), '6 ' + label + ': the beta prices (£3.99, £49.99) on the wall (' + JSON.stringify([x.vm, x.py, x.card]) + ')');
      ok(x.vmLink === NT.vm && x.vyLink === NT.vy && x.pmLink === NT.pm && x.pyLink === NT.py && x.trials.every((t) => t === false), '6 ' + label + ': and the beta links with NO Stripe trial (D2: the QR month was the trial) (' + JSON.stringify([x.vmLink, x.vyLink, x.pmLink, x.pyLink]) + ')');
      ok(/beta prices/.test(s.keep || ''), '6 ' + label + ': the wall says why: "' + s.keep + '"');
    } else {
      ok(!x.honour && x.vm === '£5.99' && !/£3\.99/.test(x.card), '6 ' + label + ': the prices after the beta (' + JSON.stringify([x.vm, x.card]) + ')');
      ok(x.vmLink === '' && x.vyLink === '' && x.pmLink === '' && x.pyLink === '' && x.foLink === x.foAfter, '6 ' + label + ': a QR account not on beta prices: no subscription link at all (there is no no-trial after-beta link, never a second trial), Lifetime unchanged (' + JSON.stringify([x.vmLink, x.vyLink, x.pmLink, x.pyLink]) + ')');
    }
    await p.context().close();
  }
  {
    // a copy changed on the device: the free mirror with a trial kind and a start in the beta
    const p = await ctxOpen(undefined, { onboarded: true, cfg: { now: AFTER }, figs: { vi_free: { u: UID, until: null, k: 'trial', s: '2026-12-01T00:00:00Z' } } });
    await go(p, '');
    const s = await look(p), x = await prices(p);
    ok(s.walled && s.state === 'plans' && !x.honour && x.vm === '£5.99', '6 an account with no trial after launch: the after-beta prices; a device-side copy grants neither the trial nor the beta price (' + JSON.stringify([s.state, x.honour, x.vm]) + ')');
    await p.context().close();
  }

  // ── 8 D2: a QR account never gets a link with a Stripe trial; everyone else is unchanged ──
  // the Stripe links that carry a 30-day trial (live, 29 Nov 2026): none of them may ever open for a QR account
  const TRIAL_LINKS = ['8x2fZbgpMdjjgdv5KK2VG08', '3cI14hc9w1ABe5na102VG0a', 'aFa3cpddAa774uN5KK2VG0d', '8x2cMZflI3IJ0ex1uu2VG0g', '00wfZb2yWcffd1jc982VG0k', 'bJecMZ0qOgvve5n7SS2VG0l'].map((k) => 'https://buy.stripe.com/' + k);
  const PLANS4 = ['vaulter_month', 'vaulter_year', 'pioneer_month', 'pioneer_year'];
  const planFacts = (p) => p.evaluate((PLANS4) => PLANS4.map((k) => ({ k, link: viPlanLink(k), trial: viPlanTrial(k), terms: viPlanTerms(k), line: viPlanLine(k), price: viPlanPrice(k) })), PLANS4);
  const wallDom = (p, bill) => p.evaluate(async (bill) => {
    viWallBilling(bill);
    const q = (t, a) => { const c = document.querySelector('#plan-wall .wall-plan[data-tier-card="' + t + '"]'); return c ? { line: (c.querySelector('[data-plan-line]') || {}).textContent || '', terms: (c.querySelector('[data-plan-terms]') || {}).textContent || '', cta: (c.querySelector('.wall-cta') || {}).textContent || '', off: !!(c.querySelector('.wall-cta') || {}).disabled } : null; };
    const opened = []; window.open = (u) => { opened.push(u); };
    const out = { v: q('vaulter'), p: q('pioneer'), lead: (document.getElementById('wall-lead') || {}).textContent || '', opened };
    for (const t of ['vaulter', 'pioneer']) { const b = document.querySelector('#plan-wall .wall-plan[data-tier-card="' + t + '"] .wall-cta'); if (b && !b.disabled) b.click(); }
    return out;
  }, bill);
  const NOW_QR = { onboarded: true, trial: { start: Date.now() - 31 * DAY, ends: Date.now() - 1 * DAY } };   // the beta is open (the real clock is before 22 Feb 2027)
  for (const w of [390, 1100]) {
    const T = '8 ' + w + ': ';
    // (a) day 31 in the beta: the wall for a QR account
    let p = await ctxOpen(w, NOW_QR); await go(p, '');
    let s = await look(p);
    ok(s.walled && s.state === 'plans' && s.wallNote === 'Your free trial has ended. Your figures are kept.', T + 'the QR day-31 wall (' + JSON.stringify([s.state, s.wallNote]) + ')');
    const f = await planFacts(p);
    ok(f[0].link === NT.vm && f[1].link === NT.vy && f[2].link === NT.pm && f[3].link === NT.py, T + 'the four links are the no-trial links (' + f.map((x) => x.link.slice(-12)).join(', ') + ')');
    ok(f.every((x) => !TRIAL_LINKS.includes(x.link) && x.trial === false), T + 'none of them is a link that carries a Stripe trial');
    ok(f.every((x) => /charged at checkout/.test(x.terms) && !/Free for|first charged|day 31|taken now/.test(x.terms) && x.line === 'Charged at checkout. Cancel any time.'), T + 'the terms and the card line say charged at checkout, no "Free for 30 days", no "first charged on day 31" (' + f[1].terms + ' | ' + f[1].line + ')');
    ok(f[1].price === '£39.99' && f[0].price === '£3.99' && f[2].price === '£5.99' && f[3].price === '£49.99', T + 'the beta prices are what the no-trial links charge (' + f.map((x) => x.price).join(', ') + ')');
    for (const bill of ['year', 'month']) {
      const d = await wallDom(p, bill);
      ok(d.v && d.p && !/Free for/.test(d.v.line + d.p.line + d.v.terms + d.p.terms + d.lead) && /charged at checkout/i.test(d.v.terms) && /charged at checkout/i.test(d.p.terms) && /^Charged at checkout\./.test(d.v.line) && /^Charged at checkout\./.test(d.p.line),
        T + bill + ': on the wall, line and terms say charged at checkout (' + JSON.stringify([d.v.line, d.p.terms]) + ')');
      ok(!/Start 30 days free/.test(d.v.cta + d.p.cta) && /pay at checkout/i.test(d.lead) && !/Nothing is charged today/.test(d.lead), T + bill + ': the buttons and the lead do not promise 30 days free (' + JSON.stringify([d.v.cta, d.p.cta, d.lead]) + ')');
      const want = bill === 'year' ? [NT.vy, NT.py] : [NT.vm, NT.pm];
      ok(d.opened.length === 2 && d.opened.every((u, i) => u.startsWith(want[i] + '?') && !TRIAL_LINKS.some((t) => u.startsWith(t + '?'))), T + bill + ': the buttons open the no-trial links (' + d.opened.map((u) => u.slice(0, 40)).join(' | ') + ')');
    }
    ok(s.fca, T + 'the FCA line stays visible on the QR wall');
    await p.context().close();
    // (b) a QR user chooses a plan during the trial (the Back Vault-It cards): the same links
    p = await ctxOpen(w, { onboarded: true, trial: { start: Date.now() - 5 * DAY, ends: Date.now() + 25 * DAY } }); await go(p, '');
    s = await look(p);
    const g = await planFacts(p);
    ok(!s.walled && g[0].link === NT.vm && g[1].link === NT.vy && g[2].link === NT.pm && g[3].link === NT.py && g.every((x) => !x.trial && /charged at checkout/.test(x.terms)), T + 'during the trial, choosing a plan also uses the no-trial links, charged at checkout (' + g.map((x) => x.link.slice(-12)).join(', ') + ')');
    const op = await p.evaluate(() => { const o = []; window.open = (u) => { o.push(u); }; showUpgrade('vaulter_year'); showUpgrade('pioneer_year'); showUpgrade('founder'); return o; });
    ok(op.length === 3 && op[0].startsWith(NT.vy + '?') && op[1].startsWith(NT.py + '?') && op[2].startsWith('https://buy.stripe.com/4gM6oB5L87YZ5yRflk2VG0b?'), T + 'showUpgrade during the trial opens the no-trial links, and the Lifetime link as before (' + op.map((u) => u.slice(-40, -20)).join(' | ') + ')');
    await p.context().close();
    // (c) everyone else is unchanged: no QR trial, the trial links and the trial wording
    p = await ctxOpen(w, { onboarded: true }); await go(p, '');
    s = await look(p);
    const h = await planFacts(p);
    ok(s.walled && h[0].link === 'https://buy.stripe.com/8x2fZbgpMdjjgdv5KK2VG08' && h[1].link === 'https://buy.stripe.com/aFa3cpddAa774uN5KK2VG0d' && h[2].link === 'https://buy.stripe.com/8x2cMZflI3IJ0ex1uu2VG0g' && h[3].link === 'https://buy.stripe.com/3cI14hc9w1ABe5na102VG0a',
      T + 'a non-QR account in the beta: the 30-day trial links, unchanged (' + h.map((x) => x.link.slice(-12)).join(', ') + ')');
    ok(h.every((x) => x.trial && /^Free for 30 days, then/.test(x.terms) && /first charged on day 31/.test(x.terms) && x.line === 'Free for 30 days. Cancel any time.'), T + 'and the trial wording is unchanged');
    const dm = await wallDom(p, 'year');
    ok(/Start 30 days free/.test(dm.v.cta) && /free for 30 days/i.test(dm.lead), T + 'the buttons and the lead still say 30 days free (' + dm.v.cta + ')');
    await p.context().close();
  }
  {
    // (d) a QR trial answer with no start date (or none at all) is not a QR account: the trial links stay, nothing is guessed from the device
    const p = await ctxOpen(undefined, { onboarded: true, figs: { vi_free: { u: UID, until: new Date(Date.now() + 9 * DAY).toISOString(), k: 'trial' } } }); await go(p, '');
    const h = await planFacts(p);
    ok(h[1].link === 'https://buy.stripe.com/aFa3cpddAa774uN5KK2VG0d' && h.every((x) => x.trial), '8 a copy of the trial mirror on the device is not a QR account: the trial links stay (the server decides)');
    ok((await look(p)).sub === WELCOME_STD, '9 and the welcome line stays the card-at-checkout line: nothing on the device switches it');
    await p.context().close();
  }

  // ── 7 everyone else: unchanged ──
  {
    const p = await ctxOpen(undefined, { cfg: { claim: 'ok' } }); await go(p, '');
    let s = await look(p);
    ok(s.welcome && !s.walled, '7 a new account with no code: the welcome questions first, as before');
    ok(s.subShown && s.sub === WELCOME_STD, '9 and its first screen keeps the card-at-checkout line (' + s.sub + ')');
    await welcomeThrough(p);
    s = await look(p);
    ok(s.walled && s.state === 'plans' && s.wallNote === null && !s.rpc.some((f) => /^vi_start_qr_trial/.test(f)) && s.ovLine === null, '7 then the card wall with the plans, no trial line, no claim asked (' + JSON.stringify([s.state, s.rpc]) + ')');
    await p.context().close();
  }

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL: script error', e.message); process.exit(1); });
