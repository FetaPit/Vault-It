// Net worth in 3D after a cloud restore on a new device (tester journey "lee", owner 29 Nov 2026: "Net worth in 3D shows £0 after a
// restore on a new device"). A fresh browser draws the 3D scene empty at first paint; the account's rows then arrive from the cloud.
// Every path a restore can arrive on must redraw the scene from the restored figures, not leave the empty first paint on screen:
//   pin   - the e-mail code or PIN sign-in (_afterVerified, auth.js)
//   start - a session found when the page opens, e.g. back from Google or an e-mail link (_initSupabaseSession, sync.js)
//   event - the auth-state SIGNED_IN event (onAuthStateChange, sync.js)
// Hand-worked case (the cloud copy): House Builder saved £9,800 (no other assets); one credit card, balance £1,100.
//   Own = cash 0 + house deposit 9,800 = £9,800. Owe = debts 1,100 = £1,100. Net worth = 9,800 - 1,100 = £8,700 (computeNetWorth).
//   The readout must say "Own £9,800 · Owe £1,100 · Net worth £8,700", and its net worth must equal computeNetWorth() and the KPI tile.
// Supabase is mocked in the page: nothing leaves the machine. Fails on the old code (the scene kept "Own £0 · Owe £0 · Net worth £0").
const vi = require('./lib/vi');
vi.planStub(null);
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const WANT = 'Own £9,800 · Owe £1,100 · Net worth £8,700';
const ROWS = {
  vi_user: { name: 'T', email: 't@t.com', joined: '2026-10-20T00:00:00.000Z' },
  ht3: { saved: 9800, target: 250000, deposits: [{ amount: 9800, date: '2026-02-11', note: '' }] },
  pos_debt1: { debts: [{ id: 1, name: 'Card', original: 1500, balance: 1100, rate: 18.9, min: 35, type: 'credit' }] }
};
const PROFILE = { is_pioneer: true, is_founder: false, plan: 'yearly', paid_until: null, is_beta: true, stripe_synced_at: null, tier: 'pioneer', billing: 'year', pro_kept: false };
const MOCK = (o) => {
  localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1'); localStorage.setItem('vi_tour_done', '1');
  localStorage.setItem('vi-theme', 'dark');
  const U = { id: 'u1', email: 't@t.com' };
  window._viListeners = []; window._viUser = U;
  const rows = Object.keys(o.rows).map(k => ({ key: k, value: o.rows[k], updated_at: '2026-11-10T09:00:00.000Z' }));
  const q = (table) => {
    const b = { _op: 'select', _eq: {}, _single: false };
    const run = async () => {
      // a session found at page open: the cloud copy arrives late, as on a real network, so the first (empty) 3D paint happens before the restore (QC, 29 Nov)
      if (table === 'vault_data' && b._op === 'select' && o.atStart) await new Promise(r => setTimeout(r, 2000));
      if (table === 'vault_data') return b._op === 'select' ? { data: rows, error: null } : { data: null, error: null };
      if (table === 'profiles' && b._op === 'select' && b._eq.id) return { data: b._single ? o.profile : [o.profile], error: null };
      return { data: b._single ? null : [], error: null };
    };
    ['select', 'eq', 'in', 'order', 'limit'].forEach(m => { b[m] = function (a, v) { if (m === 'eq') b._eq[a] = v; return b; }; });
    b.upsert = b.insert = b.update = function () { b._op = 'upsert'; return b; };
    b.delete = function () { b._op = 'delete'; return b; };
    b.single = b.maybeSingle = function () { b._single = true; return b; };
    b.then = function (res, rej) { return run().then(res, rej); };
    return b;
  };
  window.supabase = { createClient: () => ({
    from: q, rpc: async () => ({ data: null, error: null }),
    functions: { invoke: async () => ({ data: { success: true }, error: null }) },
    auth: {
      onAuthStateChange: (fn) => { window._viListeners.push(fn); return { data: { subscription: { unsubscribe() {} } } }; },
      getSession: async () => ({ data: { session: o.atStart ? { user: U, access_token: 'tok' } : null } }),
      getUser: async () => ({ data: { user: o.atStart ? U : null } }),
      refreshSession: async () => ({ data: { session: null }, error: null }),
      signOut: async () => ({ error: null })
    }
  }) };
};
const read = p => p.evaluate(() => ({
  scene: (() => { const t = nw3d.hero.totals(), f = v => '£' + Math.round(v).toLocaleString('en-GB'); return 'Own ' + f(t.assets) + ' · Owe ' + f(t.debt) + ' · Net worth ' + f(+document.getElementById('nw3d-hero-cv').dataset.net); })(),   // the text line under the scene was removed (owner, 30 Nov 2026): the figures come from the scene itself
  net: +((document.getElementById('nw3d-hero-cv') || { dataset: {} }).dataset.net),
  nw: Math.round(computeNetWorth()), kpi: (document.getElementById('kpi-nw') || {}).textContent || '',
  saved: state.saved, debt: debtTotal()
}));

const run = async (b, how) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route(/cdn\.jsdelivr\.net\/npm\/@supabase|\.supabase\.co\//, r => r.abort());
  await ctx.addInitScript(MOCK, { rows: ROWS, profile: PROFILE, atStart: how === 'start' });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => d.accept());
  await page.goto(vi.FILE_URL); await page.waitForTimeout(1500);
  if (how === 'pin') await page.evaluate(async () => { await _afterVerified(window._viUser, 't@t.com'); });
  if (how === 'event') await page.evaluate(async () => { for (const fn of window._viListeners) await fn('SIGNED_IN', { user: window._viUser, access_token: 'tok' }); });
  await page.waitForTimeout(1200);   // well inside the 4.5 s safety-net timer, which must not be what saves the figure
  const s = await read(page);
  console.log('note: ' + how + ': ' + s.scene + ' (KPI ' + s.kpi + ')');
  ok(s.saved === 9800 && s.debt === 1100, how + ': the cloud copy restored (saved ' + s.saved + ', debt ' + s.debt + ')');
  ok(s.scene === WANT, how + ': Net worth in 3D shows the restored figures, "' + WANT + '" (got "' + s.scene + '")');
  ok(s.net === 8700 && s.nw === 8700, how + ': the scene\'s net worth reconciles with computeNetWorth (scene ' + s.net + ', computeNetWorth ' + s.nw + ')');
  ok(/^£8(,700|\.7k)$/.test(s.kpi.trim()), how + ': the net worth KPI tile agrees (' + s.kpi + ', shortened to £8.7k on the tile)');
  ok(errs.filter(e => !/supabase|Failed to fetch|NetworkError/i.test(e)).length === 0, how + ': no page errors' + (errs.length ? ': ' + errs.join(' | ').slice(0, 300) : ''));
  await ctx.close();
};

(async () => {
  const b = await chromium.launch();
  for (const how of ['pin', 'start', 'event']) await run(b, how);
  await b.close();
  console.log(fails ? `FAILURES ${fails}` : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: script error', e); process.exit(1); });
