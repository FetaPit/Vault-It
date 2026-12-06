// Free debt help access (owner, 3 Dec 2026: "for those coming for debt advice ... they can use the tool for free, but just the
// dashboard, budgeting and debt tabs. The rest are gated for advertised on the free app, but gated. So the next step up would be
// Vaulter subscription."; decided: a partner code unlocks it, no card; docs/briefs/FREE_DEBT_HELP_ACCESS.md). With a stand-in Supabase:
//   1  the plan wall offers the partner code: one field, one button, no card and no checkout
//   2  a wrong, switched-off or too-many-tries code says so plainly; nothing on the device changes
//   3  a good code drops the wall: Overview, Budget and Debt tracker open and editable
//   4  every other tab stays in the nav with the brand lock; opening one shows "Vaulter unlocks this" and the Vaulter card (390 and 1100)
//   5  Settings says "Free debt help access, via <partner>"
//   6  a paid plan always wins (no locks); an older server without the column gives nobody free access
// Run: node tests/test_free_debt_help.js   (SHOTS=1 also writes shots/qc/free-debt-*.png)
const vi = require('./lib/vi');
vi.planStub(null);   // this test answers for the server itself
const { chromium } = require('playwright');
const APP = process.env.VI_APP || vi.FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const UID = '11111111-1111-4111-8111-111111111111';
const UNPAID = { is_pioneer: false, is_founder: false, plan: null, paid_until: null, is_beta: false, stripe_synced_at: null, tier: null, billing: null, pro_kept: false, free_access: null, free_access_at: null };
const FREE = Object.assign({}, UNPAID, { free_access: 'Test Charity', free_access_at: new Date().toISOString() });
const PAIDFREE = Object.assign({}, FREE, { is_pioneer: true, plan: 'monthly', tier: 'vaulter', billing: 'month', paid_until: new Date(Date.now() + 20 * 864e5).toISOString() });
const MOCK = (o) => `
  window.__prof = ${JSON.stringify(o.prof || null)}; window.__old022 = ${!!o.old022};
  window.__sess = { user: { id: '${UID}', email: 't@t.com', created_at: new Date().toISOString() } };
  window.__opened = []; window.open = function (u) { window.__opened.push(String(u)); return null; };
  window.__rpcs = []; window.__rpcAnswer = null;
  const pick = (row, cols) => { if (!row || cols === '*') return row; const o = {}; cols.split(',').forEach((c) => { if (c in row) o[c] = row[c]; }); return o; };
  const answer = (t, cols) => {
    if (t === 'profiles' && window.__old022 && /free_access/.test(cols)) return { data: null, error: { code: '42703', message: 'column profiles.free_access does not exist' } };
    if (t === 'profiles' && cols !== 'stripe_synced_at') return window.__prof ? { data: pick(window.__prof, cols), error: null } : { data: null, error: { code: 'PGRST116', message: 'no rows' } };
    if (t === 'profiles') return { data: [], error: null };
    return { data: [], error: null };
  };
  const qb = (t) => { const q = { cols: '', select(c) { this.cols = c || ''; return this; }, eq() { return this; }, limit() { return this; }, order() { return this; }, single() { return this; }, maybeSingle() { return this; }, in() { return this; },
    upsert() { return Promise.resolve({ error: null }); }, insert() { return Promise.resolve({ error: null }); }, update() { return this; }, delete() { return this; },
    then(res, rej) { return Promise.resolve(answer(t, this.cols)).then(res, rej); } }; return q; };
  Object.defineProperty(window, 'supabase', { configurable: true, get() { return { createClient: () => ({
    auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), getSession: async () => ({ data: { session: window.__sess } }), signOut: async () => ({}), refreshSession: async () => ({ data: { session: window.__sess } }), getUser: async () => ({ data: { user: window.__sess.user } }) },
    functions: { invoke: async () => ({ data: null, error: { message: 'n/a' } }) },
    rpc: async (fn, args) => { window.__rpcs.push([fn, args]); if (fn === 'redeem_partner_code' && window.__rpcAnswer) { const a = window.__rpcAnswer; if (a.status === 'ok') window.__prof = ${JSON.stringify(FREE)}; return { data: a, error: null }; } return { data: [], error: null }; },
    from: qb }) }; }, set() {} });`;
const FIGS = { pos_ov1: { income: [{ id: 1, name: 'Wages', amount: 1900 }, { id: 2, name: 'Side job', amount: 300 }], expenses: [{ id: 3, name: 'Rent', amount: 800 }] } };
const seed = (o) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('vi-theme', o.theme || 'dark'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1'); localStorage.setItem('vi_tour_done', '1');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_last_email', 't@t.com');
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', goal: '2', logins: 9 }));
  Object.keys(o.figs || {}).forEach((k) => localStorage.setItem(k, JSON.stringify(o.figs[k])));
};
const LOCKED = ['house', 'assets', 'biz', 'achievements'], FREE_TABS = ['overview', 'budget', 'debt'];
const look = (p) => p.evaluate(([LOCKED, FREE_TABS]) => {
  const shown = (e) => { if (typeof e === 'string') e = document.querySelector(e); if (!e) return false; const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && e.getClientRects().length > 0; };
  const wall = document.getElementById('plan-wall'), btn = (t) => document.querySelector('#vi-tabs .tab-btn[data-tab="' + t + '"]');
  const lockOn = (t) => { const b = btn(t); const l = b && b.querySelector('.vi-tab-lock'); return !!l && shown(l) && !!l.querySelector('use[href="#vi-lock"]'); };
  return { wall: shown('#plan-wall'), state: wall ? wall.getAttribute('data-state') : null, nav: shown('#topnav'),
    locked: LOCKED.filter((t) => shown(btn(t)) && lockOn(t)), lockedFree: FREE_TABS.filter(lockOn), freeShown: FREE_TABS.filter((t) => shown(btn(t))),
    income: ((JSON.parse(localStorage.getItem('pos_ov1') || '{}') || {}).income || []).map((r) => r.name).join(),
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, plan: typeof _viPlanState !== 'undefined' ? _viPlanState : null };
}, [LOCKED, FREE_TABS]);

(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (o) => {
    const w = o.width || 1100, phone = w < 700;
    const ctx = await b.newContext({ viewport: { width: w, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone, acceptDownloads: true });
    await ctx.route(/supabase-js|supabase\.co|googleapis|gstatic|cloudflare|jsdelivr|unpkg/, (r) => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(MOCK(o)); await p.addInitScript(seed, o);
    try { await p.goto(APP); } catch (e) { if (!/interrupted|ERR_ABORTED/.test(e.message)) throw e; }
    await p.waitForTimeout(o.wait || 2500);
    return p;
  };
  const shot = async (p, sel, name) => { if (!process.env.SHOTS) return; try { await p.locator(sel).first().screenshot({ path: 'shots/qc/' + name + '.png' }); } catch (e) { console.log('shot failed', name, e.message); } };

  // ── 1  the wall offers the code ──
  let p = await open({ prof: UNPAID, figs: FIGS });
  let s = await look(p);
  ok(s.wall && s.state === 'plans', '1 an account with no plan meets the wall (' + s.state + ')');
  const form = await p.evaluate(() => {
    const box = document.getElementById('wall-code'), inp = document.getElementById('wall-code-input'), btn = document.getElementById('wall-code-btn');
    const shown = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
    return { box: shown(box), text: box ? box.textContent.replace(/\s+/g, ' ') : '', inp: shown(inp), btn: shown(btn), lab: !!(inp && (inp.labels && inp.labels.length || inp.getAttribute('aria-label'))),
      inputs: box ? box.querySelectorAll('input').length : 0, buttons: box ? box.querySelectorAll('button').length : 0 };
  });
  ok(form.box && form.inp && form.btn, '1 the plan wall shows the code field and its button');
  ok(/Getting help from a debt charity\? Enter the code they gave you\./.test(form.text), '1 it says "Getting help from a debt charity? Enter the code they gave you." (' + form.text.slice(0, 120) + ')');
  ok(form.inputs === 1 && form.buttons === 1 && form.lab, '1 one labelled field, one button, nothing about a card');
  ok(!/card/i.test(form.text), '1 no card is asked for');
  await shot(p, '#plan-wall .wall-box', 'free-debt-wall_dark_1100');

  // ── 2  wrong, switched off, too many tries ──
  const tryCode = async (code, answer) => p.evaluate(async ([code, answer]) => {
    window.__rpcAnswer = answer; window.__opened = []; document.getElementById('wall-code-input').value = code;
    await viWallRedeem(document.getElementById('wall-code-btn'));
    return { msg: (document.getElementById('wall-code-msg') || {}).textContent || '', opened: window.__opened.length, rpc: window.__rpcs[window.__rpcs.length - 1] };
  }, [code, answer]);
  const before = await p.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  let r = await tryCode('nope', { status: 'wrong' });
  ok(/not (right|recognised)|check/i.test(r.msg) && r.opened === 0, '2 a wrong code says so plainly (' + r.msg + ')');
  ok(r.rpc && r.rpc[0] === 'redeem_partner_code' && r.rpc[1] && r.rpc[1].p_code === 'nope', '2 the code goes to the server to check (redeem_partner_code)');
  r = await tryCode('OLDHELP', { status: 'off' });
  ok(/switched off|no longer/i.test(r.msg), '2 a switched-off code says so plainly (' + r.msg + ')');
  r = await tryCode('GUESS', { status: 'wait', retry_after: 1800 });
  ok(/too many/i.test(r.msg) && /30 minutes/.test(r.msg), '2 too many tries says so and how long to wait (' + r.msg + ')');
  r = await tryCode('', null);
  ok(/enter/i.test(r.msg), '2 an empty field asks for the code (' + r.msg + ')');
  const after = await p.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  ok(before === after, '2 nothing on the device changes after a refused code');
  s = await look(p);
  ok(s.wall && s.state === 'plans', '2 the wall stays up');
  ok(await p.evaluate(() => { const e = document.getElementById('wall-export'); return !!e && getComputedStyle(e).display !== 'none'; }), '2 Download my data is still there');

  // ── 3  a good code ──
  r = await tryCode('TESTHELP', { status: 'ok', partner: 'Test Charity' });
  await p.waitForTimeout(400);
  s = await look(p);
  ok(!s.wall && s.nav && s.plan === 'free', '3 a good code drops the wall: the app opens on free access (' + JSON.stringify({ wall: s.wall, plan: s.plan }) + ')');
  ok(r.opened === 0, '3 no checkout, no card');
  ok(/Test Charity/.test(await p.evaluate(() => document.getElementById('toast').textContent)), '3 it says who the access comes from');
  await p.context().close();

  // ── 3, 4  free access on load, at 390 and 1100, Night and Daylight ──
  for (const width of [390, 1100]) for (const theme of ['dark', 'light']) {
    p = await open({ prof: FREE, figs: FIGS, width, theme });
    s = await look(p);
    const tag = '(' + width + ' ' + theme + ')';
    ok(!s.wall && s.plan === 'free', '3 free access: no wall ' + tag);
    ok(s.freeShown.length === 3 && s.lockedFree.length === 0, '4 Overview, Budget and Debt tracker are in the nav with no lock ' + tag + ' ' + JSON.stringify(s.lockedFree));
    ok(s.locked.length === LOCKED.length, '4 House builder, Assets, Entrepreneur and Wealth Roadmap stay in the nav with the brand lock ' + tag + ' ' + JSON.stringify(s.locked));
    ok(!s.sideways, '4 no sideways scroll ' + tag);
    if (width === 1100 && theme === 'dark') {
      for (const t of FREE_TABS) {
        const v = await p.evaluate((t) => { showTab(t); const pn = document.getElementById('tab-' + t), lk = document.getElementById('vi-free-lock');
          return { panel: !!pn && getComputedStyle(pn).display !== 'none', lock: !!lk && getComputedStyle(lk).display !== 'none', block: viBlockEdit() }; }, t);
        ok(v.panel && !v.lock && !v.block, '3 ' + t + ' opens and can be edited');
      }
      await p.evaluate(() => { showTab('budget'); delIncome(2); }); await p.waitForTimeout(200);
      ok((await look(p)).income === 'Wages', '3 editing works on a free tab (a budget row can be deleted)');
    }
    for (const t of LOCKED) {
      const v = await p.evaluate((t) => { showTab(t); const pn = document.getElementById('tab-' + t), lk = document.getElementById('vi-free-lock');
        const shown = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
        return { panel: shown(pn), lock: shown(lk), text: lk ? lk.textContent.replace(/\s+/g, ' ') : '', cta: lk ? (lk.querySelector('[data-plan]') || {}).getAttribute && lk.querySelector('[data-plan]').getAttribute('data-plan') : null,
          active: (document.querySelector('#vi-tabs .tab-btn.active') || {}).getAttribute ? document.querySelector('#vi-tabs .tab-btn.active').getAttribute('data-tab') : null }; }, t);
      ok(!v.panel && v.lock && /Vaulter unlocks this/.test(v.text) && /Vaulter/.test(v.text.replace('Vaulter unlocks this', '')) && /^vaulter_/.test(v.cta || ''), '4 opening ' + t + ' shows "Vaulter unlocks this" and the Vaulter card, not the tab ' + tag + ' (' + v.text.slice(0, 90) + ')');
      ok(v.active === t, '4 the locked tab shows as the one chosen ' + tag);
      const names = { house: 'House builder', assets: 'Assets and liabilities', biz: 'Entrepreneur', achievements: 'Wealth Roadmap' };
      ok(v.text.indexOf(names[t] + ' is part of Vaulter. Your free access, via Test Charity, opens Overview, Budget and Debt tracker.') > -1, '4 it names the tab and the partner ' + tag);
      if (t === 'house') await shot(p, '#vi-free-lock', 'free-debt-lock_' + theme + '_' + width);
    }
    ok(!(await look(p)).sideways, '4 no sideways scroll on the locked view ' + tag);
    if (width === 1100 && theme === 'dark') {
      const up = await p.evaluate(() => { window.__opened = []; document.querySelector('#vi-free-lock [data-plan]').click(); return window.__opened.length; });
      ok(up === 1, '4 the Vaulter button opens the Vaulter checkout (the next step up)');
      // ── 5  Settings ──
      const set = await p.evaluate(() => { showSettings(); const e = document.getElementById('set-pioneer-inactive'), bd = document.getElementById('set-pioneer-badge');
        return { text: e ? e.textContent : '', shown: !!e && getComputedStyle(e).display !== 'none', badge: bd ? bd.textContent : '' }; });
      ok(set.shown && /Free debt help access, via Test Charity/.test(set.text), '5 Settings says "Free debt help access, via Test Charity" (' + set.text.slice(0, 100) + ')');
      ok(!/NO PLAN/.test(set.badge), '5 the badge does not say "no plan" (' + set.badge + ')');
      await shot(p, '#set-pioneer-inactive', 'free-debt-settings_dark_1100');
    }
    await p.context().close();
  }

  // ── 6  paid wins; an older server gives nobody free access ──
  p = await open({ prof: PAIDFREE, figs: FIGS });
  s = await look(p);
  ok(!s.wall && s.plan === 'on' && s.locked.length === 0, '6 a paid plan always wins: on a plan, nothing locked (' + JSON.stringify({ plan: s.plan, locked: s.locked }) + ')');
  ok(await p.evaluate(() => { showTab('house'); const lk = document.getElementById('vi-free-lock'); return !lk || getComputedStyle(lk).display === 'none'; }), '6 on a plan House builder opens as usual');
  await p.context().close();
  p = await open({ prof: FREE, figs: FIGS, old022: true });
  s = await look(p);
  ok(s.wall && s.state === 'plans' && s.plan === 'off', '6 a server without migration 022 cannot answer for free access: the wall stays up (' + s.state + ')');
  await p.context().close();

  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fails ? '\nFAILURES ' + fails : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})();
