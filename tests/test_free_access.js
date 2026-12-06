// Free access (owner, 28 Nov 2026: "I need to beable to access with [the owner's address] without paying"; picked: a server-side free-access list,
// "option one but ensure new users with access get the onboarding always"; migration 016, tests/test_016.mjs for the server side) and the Settings
// plan line for accounts that have not paid (tester mo, 29 Nov 2026: Settings told a hand-set tester "You are on Pioneer (yearly). Thank you for
// backing Vault-It"). With a stand-in Supabase that answers the profile read and the vi_free_access call:
//   1  an account on the list with no plan: the app opens, the plans never show first, Settings says "Free access." (no end date), no "yearly",
//      no "thank you for backing", no buy buttons, no Manage plan; the account is not paid (viPaid false, no vi_pioneer) and Pro is open
//   2  on the list until launch: "Free access until 22 February 2027."
//   3  not on the list, or the server without migration 016 (function does not exist): the card wall shows the plans, as before, no page errors
//   4  a paying account: vi_free_access is never asked, the wording stays "You are on ... Thank you for backing Vault-It", Manage plan shows
//   5  a plan set by hand with no Stripe record (the mo case): "Free access." or with the list's end date, never "yearly" or the thank-you; no Manage plan
//   6  a new sign-up with free access gets the whole onboarding: the welcome questions first, then the app (not the plans) and the tour
//   7  a free-access answer kept for another account on this device opens nothing and labels nothing
// Run: node tests/test_free_access.js
const vi = require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
vi.planStub(null);                // this test answers for the server itself
const { chromium } = require('playwright');
const APP = process.env.VI_APP || vi.FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const UID = '11111111-1111-4111-8111-111111111111';
const UNPAID = { is_pioneer: false, is_founder: false, plan: null, paid_until: null, is_beta: true, stripe_synced_at: null, tier: null, billing: null, pro_kept: false };
const PAID = { is_pioneer: true, is_founder: false, plan: 'yearly', paid_until: new Date(Date.now() + 300 * 864e5).toISOString(), is_beta: true, stripe_synced_at: new Date().toISOString(), tier: 'pioneer', billing: 'year', pro_kept: false };
const HAND = { is_pioneer: true, is_founder: false, plan: 'yearly', paid_until: null, is_beta: true, stripe_synced_at: null, tier: 'pioneer', billing: 'year', pro_kept: false };   // set by hand in the database, as the beta testers were
const LAUNCH = '2027-02-22T00:00:00+00:00';
// free: 'yes' (no end date) | 'until' (launch) | 'no' | 'missing' (migration 016 not applied)
const MOCK = (o) => `
  window.__prof = ${JSON.stringify(o.prof)}; window.__free = ${JSON.stringify(o.free)}; window.__rpc = []; window.__states = [];
  window.__sess = { user: { id: '${UID}', email: 't@t.com', created_at: new Date().toISOString() } };
  const answer = (t, cols) => {
    if (t === 'profiles' && cols !== 'stripe_synced_at' && cols !== '*') return window.__prof ? { data: window.__prof, error: null } : { data: null, error: { code: 'PGRST116', message: 'no rows' } };
    if (t === 'profiles') return { data: cols === '*' ? window.__prof : [], error: null };
    return { data: [], error: null };
  };
  const qb = (t) => { const q = { cols: '', select(c) { this.cols = c || ''; return this; }, eq() { return this; }, limit() { return this; }, order() { return this; }, single() { return this; }, maybeSingle() { return this; },
    upsert() { return Promise.resolve({ error: null }); }, delete() { return this; },
    then(res, rej) { return Promise.resolve(answer(t, this.cols)).then(res, rej); } }; return q; };
  const rpc = async (fn) => {
    window.__rpc.push(fn);
    if (fn !== 'vi_free_access') return { data: [], error: null };
    await new Promise((r) => setTimeout(r, 300));   // a real round trip: the wall must wait for it, not show the plans first
    const f = window.__free;
    if (f === 'missing') return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.vi_free_access without parameters in the schema cache' } };
    if (f === 'yes') return { data: [{ free: true, until: null }], error: null };
    if (f === 'until') return { data: [{ free: true, until: '${LAUNCH}' }], error: null };
    return { data: [{ free: false, until: null }], error: null };
  };
  Object.defineProperty(window, 'supabase', { configurable: true, get() { return { createClient: () => ({
    auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), getSession: async () => ({ data: { session: window.__sess } }), signOut: async () => ({}), refreshSession: async () => ({ data: { session: window.__sess } }), verifyOtp: async () => ({ error: { message: 'x' } }) },
    functions: { invoke: async () => ({ data: null, error: { message: 'n/a' } }) }, rpc, from: qb }) }; }, set() {} });
  // every state the card wall shows while the page loads
  document.addEventListener('DOMContentLoaded', () => { const w = document.getElementById('plan-wall'); if (!w) return;
    const rec = () => window.__states.push((document.documentElement.classList.contains('vi-walled') ? 'walled:' : 'open:') + (w.getAttribute('data-state') || ''));
    new MutationObserver(rec).observe(w, { attributes: true, attributeFilter: ['data-state'] }); new MutationObserver(rec).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); });`;
const seed = (o) => {
  localStorage.setItem('vi-theme', o.theme || 'dark'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_last_email', 't@t.com');
  localStorage.setItem('vi_user', JSON.stringify(o.fresh ? { email: 't@t.com' } : { name: 'T', email: 't@t.com', goal: '2', logins: 3 }));
  if (!o.fresh) localStorage.setItem('vi_tour_done', 'done');
  if (o.mirror) localStorage.setItem('vi_free', JSON.stringify(o.mirror));
};
const look = (p) => p.evaluate(() => {
  const wall = document.getElementById('plan-wall'), shown = (el) => !!el && getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
  return { walled: document.documentElement.classList.contains('vi-walled'), state: wall ? wall.getAttribute('data-state') : null, planState: _viPlanState,
    tab: shown(document.querySelector('.tab-panel.active')), welcome: shown(document.getElementById('welcome-overlay')), states: window.__states.slice(), rpc: window.__rpc.slice(),
    paid: viPaid(), free: typeof viFree === 'function' ? viFree() : null, pro: viPro(), pioneer: localStorage.getItem('vi_pioneer'), mirror: localStorage.getItem('vi_free') };
});
const settings = (p) => p.evaluate(() => {
  showSettings();
  const box = document.querySelector('#settings-modal .set-plan'), shown = (el) => !!el && getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
  const line = document.getElementById('set-plan-line');
  return { text: box ? box.innerText : '', line: line ? line.textContent : '', active: shown(document.getElementById('set-pioneer-active')),
    inactive: shown(document.getElementById('set-pioneer-inactive')), buy: [].some.call(document.querySelectorAll('#settings-modal .set-tiers, #settings-modal [data-plan-buy]'), shown),
    manage: [].some.call(document.querySelectorAll('#settings-modal [data-manage-plan]'), shown), fca: /Not regulated by the FCA\. Not financial advice\./.test(document.body.innerText) };
});

(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (o, w) => {
    const ctx = await b.newContext({ viewport: { width: w || 1100, height: (w || 1100) < 700 ? 844 : 900 } });
    await ctx.route(/supabase-js|supabase\.co|googleapis|gstatic|cloudflare|jsdelivr|unpkg/, (r) => r.abort());   // never the real services
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(MOCK(o)); await p.addInitScript(seed, o);
    await p.goto(APP); await p.waitForTimeout(o.wait || 2500);
    return p;
  };
  const noPaidWords = (t) => !/yearly|monthly|thank you for backing/i.test(t);

  // ── 1 on the list, no end date ──
  for (const w of [1100, 390]) {
    const T = w + ': ';
    let p = await open({ prof: UNPAID, free: 'yes' }, w);
    let s = await look(p);
    ok(!s.walled && s.planState === 'on' && s.tab, T + '1 an account on the free-access list opens the app (' + s.planState + ')');
    ok(!s.states.some((x) => /plans/.test(x)), T + '1 the plans never showed while the page loaded (' + s.states.join(' ') + ')');
    ok(s.rpc.filter((f) => f === 'vi_free_access').length >= 1, T + '1 the app asked the server (vi_free_access)');
    ok(s.paid === false && s.pioneer === null && s.free === true, T + '1 not paid in Stripe terms: viPaid false, no vi_pioneer; free access mirrored for labels');
    ok(s.pro === true, T + '1 Pro is open (as the hand-set Pioneer of the beta testers was)');
    const st = await settings(p);
    ok(st.active && st.line === 'Free access.' && !st.inactive, T + '1 Settings says "Free access." (' + st.line + ')');
    ok(noPaidWords(st.line) && !/You are on/.test(st.line), T + '1 no "yearly", "monthly", "You are on" or "Thank you for backing" in the plan line');
    ok(!st.buy && !st.manage, T + '1 no buy buttons and no Manage plan (nothing in Stripe to manage) (' + JSON.stringify({ buy: st.buy, manage: st.manage }) + ')');
    ok(st.fca, T + '1 the FCA line stays visible');
    await p.context().close();
  }

  // ── 2 until launch ──
  let p = await open({ prof: UNPAID, free: 'until' });
  let s = await look(p), st = await settings(p);
  ok(!s.walled && s.planState === 'on', '2 on the list until launch: the app opens');
  ok(st.line === 'Free access until 22 February 2027.', '2 Settings says "Free access until 22 February 2027." (' + st.line + ')');
  await p.context().close();

  // ── 3 not on the list / no migration 016 ──
  for (const f of ['no', 'missing']) {
    const n0 = errs.length;
    p = await open({ prof: UNPAID, free: f });
    s = await look(p);
    ok(s.walled && s.state === 'plans' && s.planState === 'off', '3 ' + (f === 'no' ? 'not on the list' : 'the server without migration 016') + ': the card wall shows the plans, as before (' + s.state + ')');
    ok(s.free === false && s.mirror === null && s.pro === false, '3 ' + f + ': nothing free is mirrored or opened');
    ok(errs.length === n0, '3 ' + f + ': no page errors' + (errs.length > n0 ? ': ' + errs.slice(n0).join(' | ') : ''));
    await p.context().close();
  }

  // ── 4 a paying account ──
  p = await open({ prof: PAID, free: 'yes' });
  s = await look(p); st = await settings(p);
  ok(!s.walled && s.planState === 'on' && s.paid === true, '4 a paying account opens the app');
  ok(s.rpc.indexOf('vi_free_access') < 0 && s.mirror === null, '4 vi_free_access is not asked for a paying account (' + s.rpc.join(',') + ')');
  ok(s.states.every((x) => !/plans/.test(x)), '4 no wall flicker for a paying account');
  ok(st.line === 'You are on Pioneer (yearly). Thank you for backing Vault-It.' && st.manage, '4 the paid wording and Manage plan stay (' + st.line + ')');
  await p.context().close();

  // ── 5 a plan set by hand (tester mo) ──
  for (const f of ['no', 'until']) {
    p = await open({ prof: HAND, free: f });
    s = await look(p); st = await settings(p);
    ok(!s.walled && s.planState === 'on', '5 ' + f + ': a hand-set plan opens the app');
    const want = f === 'until' ? 'Free access until 22 February 2027.' : 'Free access.';
    ok(st.line === want && noPaidWords(st.line), '5 ' + f + ': Settings says "' + want + '", never "yearly" or the thank-you (' + st.line + ')');
    ok(!st.manage && !st.buy, '5 ' + f + ': no Manage plan and no buy buttons');
    await p.context().close();
  }

  // ── 6 a new sign-up with free access: the whole onboarding ──
  for (const w of [1100, 390]) {
    const T = w + ': ';
    p = await open({ prof: UNPAID, free: 'yes', fresh: true }, w);
    s = await look(p);
    ok(s.welcome && !s.walled, T + '6 a new free-access account meets the welcome questions first');
    await p.click('#w-opts .welcome-opt[data-val="2"]'); await p.click('#wz-s1 .welcome-cta'); await p.waitForTimeout(250);
    await p.click('#wz-s2 .wz-skip'); await p.waitForTimeout(250); await p.click('#w-finish'); await p.waitForTimeout(1800);
    s = await look(p);
    const tour = await p.evaluate(() => ({ done: localStorage.getItem('vi_tour_done'), card: (() => { const c = document.getElementById('vt-card'); return !!c && getComputedStyle(c).display !== 'none' && c.getClientRects().length > 0; })(),
      note: (() => { const t = document.getElementById('tester-welcome'); return !!t && !t.classList.contains('hidden'); })() }));
    ok(!s.walled && !s.welcome && s.planState === 'on' && !s.states.some((x) => /plans/.test(x)), T + '6 after the questions the app opens, not the plans (' + s.states.join(' ') + ')');
    ok(tour.done === 'offered' || tour.card || tour.note, T + '6 the tour (or the note before it) follows, as for any new user (' + JSON.stringify(tour) + ')');
    await p.context().close();
  }

  // ── 7 another account's answer on this device ──
  p = await open({ prof: UNPAID, free: 'no', mirror: { u: 'someone-else', until: null } });
  s = await look(p);
  ok(s.walled && s.state === 'plans' && s.free === false && s.mirror === null, '7 a free-access answer kept for another account opens nothing and is replaced by this account\'s answer');
  const other = await p.evaluate(() => { localStorage.setItem('vi_free', JSON.stringify({ u: 'someone-else', until: null })); const F = typeof viFree === 'function' ? viFree : () => null; const a = F(); localStorage.setItem('vi_free', JSON.stringify({ u: _viPlanUid(), until: '2020-01-01T00:00:00Z' })); const b = F(); localStorage.removeItem('vi_free'); return { a, b }; });
  ok(other.a === false && other.b === false, '7 the label ignores another account\'s answer and one whose end date has passed (' + JSON.stringify(other) + ')');
  await p.context().close();

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: script error', e.message); process.exit(1); });
