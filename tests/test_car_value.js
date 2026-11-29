// v0.96 money logic (owner, 29 Nov 2026): "Liabilities such as a car does not automatically mean they owe money, jys that it is a
// depreciating item with running cost and is not generating income, the value still add to net worth."
// Owner's picks: keep the name "Liabilities"; each item says it loses value, has running costs and earns no income; its value counts
// towards net worth; any finance on it stays a separate debt in the Debt tracker. The Debt tracker (debtTotal) is the only money owed.
//
// Hand-worked cases (net worth = what you own - what you owe; a Liabilities item's depreciated value is owned, never owed):
//   Golden: cash £5,000; car £8,000 added today (15%/yr, so £8,000 today); car loan £3,000 in the Debt tracker.
//     own  = 5,000 + 8,000 = 13,000;  owe = 3,000 (the loan only);  net worth = 13,000 - 3,000 = £10,000.
//     (Read as "the car is owed": 5,000 - 8,000 - 3,000 = -£6,000. That reading is wrong.)
//   Running costs: same, car at 0%/yr with £150/mo running, held 4 months (4 x 30.44 days).
//     Running costs so far = 150 x 4 = £600. Old code took it off: 13,000 - 600 - 3,000 = £9,400. Running costs are spending
//     (already out of cash and in the Budget), not a debt, so now: 13,000 - 3,000 = £10,000, and Owe stays £3,000.
//   One year on: car £8,000 at 15%/yr added 365.25 days ago: 8,000 x 0.85 = £6,800; net worth 5,000 + 6,800 - 3,000 = £8,800.
//   Zero value: car £0: net worth 5,000 + 0 - 3,000 = £2,000.  Depreciated to £0: £8,000 at 100%/yr, a year on: 8,000 x 0^1 = 0, £2,000.
//   No liabilities: £2,000.  Old saved shape (no depRate, runningCost or addedDate): a £3,000 van counts £3,000, net worth £5,000.
// Pounds are compared within half a penny (float safety); screen figures through gbpFmt. Run: node tests/test_car_value.js
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const DAY = 864e5, near = (a, b) => Math.abs(a - b) < 0.005;
const seed = (o) => {
  if (localStorage.getItem('pos_al1')) return;
  localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  if (o.theme) localStorage.setItem('vi-theme', o.theme);
  // an old snapshot recorded with the old sign stays exactly as recorded
  localStorage.setItem('pos_ov1', JSON.stringify({ snapshots: [{ month: '2026-01', nw: 1234, debt: 4321, liab: 600, income: 0 }] }));
  localStorage.setItem('pos_debt1', JSON.stringify({ debts: [{ id: 1, name: 'Car loan', original: 3000, balance: 3000, rate: 0, min: 100, type: 'car' }] }));
  const liab = o.liab.map(l => Object.assign({}, l, l.ageDays != null ? { addedDate: new Date(Date.now() - l.ageDays * 864e5).toISOString() } : {}));
  liab.forEach(l => delete l.ageDays);
  localStorage.setItem('pos_al1', JSON.stringify({ cashAccounts: [{ id: 5, name: 'Savings', type: 'Savings', balance: 5000 }], liabilities: liab }));
};
const probe = () => {
  const t = (id) => (document.getElementById(id) || {}).textContent || '';
  const tot = nw3d.hero.totals(), cv = document.getElementById('nw3d-hero-cv');
  const sec = [...document.querySelectorAll('#sb-ledger .sb-lg-h')].map(h => { const rows = []; for (let e = h.nextElementSibling; e && !e.classList.contains('sb-lg-h'); e = e.nextElementSibling) rows.push(e.textContent); return [h.textContent, rows]; });
  const card = document.getElementById('ov-assets-summary'), rows = [...card.querySelectorAll('.ov-sum-v')].map(e => e.textContent);
  const pts = (document.getElementById('nwChart')._points || []), now = pts[pts.length - 1] || {};
  const panel = document.getElementById('assets-liabilities');
  return { nw: computeNetWorth(), assets: alTotalAssets() + totalAssets(), debt: debtTotal() + totalDebts(), run: alTotalLiab(), val: alLiabAssetTotal(),
    fmt: { nw: gbpFmt(computeNetWorth()), own: gbpFmt(alTotalAssets() + totalAssets()), val: gbpFmt(alLiabAssetTotal()) },
    kpi: { nw: t('kpi-nw'), assets: t('kpi-assets'), debt: t('kpi-debt-total'), liab: t('kpi-liab'), liabSub: t('kpi-liab-sub') },
    sb: { nw: t('sb-nw'), assets: t('sb-assets'), debt: t('sb-debt'), sec: sec },
    n3: { assets: tot.assets, debt: tot.debt, net: +cv.dataset.net, cols: cv.dataset.cols, read: t('nw3d-hero-read') },
    card: { total: (card.querySelector('.ov-sum-total') || {}).textContent, rows: rows, labels: [...card.querySelectorAll('.ov-sum-l')].map(e => e.textContent) },
    liabNext: t('ov-liab-next'), chartDebt: now.debt, fcDebt: viForecast(1).pts[0].debt,
    snaps: JSON.stringify(ovState.snapshots.filter(s => s.month === '2026-01')),
    saved: JSON.parse(localStorage.getItem('pos_al1')).liabilities,
    panelText: panel ? panel.textContent : '', tiles: [...document.querySelectorAll('#liabilities-list .wi-tile')].map(e => e.textContent),
    subTotal: t('subtab-total-liab'), totalFont: getComputedStyle(document.getElementById('subtab-total-liab')).fontFamily,
    tileVal: [...document.querySelectorAll('#liabilities-list .li-val')].map(e => getComputedStyle(e).color), amber: getComputedStyle(document.documentElement).getPropertyValue('--amber').trim(),
    red: (() => { const s = document.createElement('span'); s.style.color = 'var(--re)'; document.body.appendChild(s); const c = getComputedStyle(s).color; s.remove(); return c; })(),
    hScroll: document.documentElement.scrollWidth - innerWidth };
};
const CASES = [
  { k: 'golden', liab: [{ id: 9, name: 'Car', value: 8000, rate: 0, depRate: 15, runningCost: 0, ageDays: 0 }], nw: 10000, own: 13000, val: 8000, run: 0 },
  { k: 'running costs', liab: [{ id: 9, name: 'Car', value: 8000, rate: 0, depRate: 0, runningCost: 150, ageDays: 4 * 30.44 }], nw: 10000, own: 13000, val: 8000, run: 600 },
  { k: 'one year on', liab: [{ id: 9, name: 'Car', value: 8000, rate: 0, depRate: 15, runningCost: 0, ageDays: 365.25 }], nw: 8800, own: 11800, val: 6800, run: 0 },
  { k: 'zero value', liab: [{ id: 9, name: 'Car', value: 0, rate: 0, depRate: 15, runningCost: 0, ageDays: 0 }], nw: 2000, own: 5000, val: 0, run: 0 },
  { k: 'depreciated to £0', liab: [{ id: 9, name: 'Car', value: 8000, rate: 0, depRate: 100, runningCost: 0, ageDays: 365.25 }], nw: 2000, own: 5000, val: 0, run: 0 },
  { k: 'no liabilities', liab: [], nw: 2000, own: 5000, val: 0, run: 0 },
  { k: 'old saved shape', liab: [{ id: 7, name: 'Van', value: 3000 }], nw: 5000, own: 8000, val: 3000, run: 0 },
];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const runs = CASES.map(c => Object.assign({ w: 1100 }, c)).concat([Object.assign({}, CASES[0], { w: 390, k: 'golden 390' }), Object.assign({}, CASES[1], { w: 390, k: 'running costs, Daylight', theme: 'light' })]);
  for (const c of runs) {
    const ctx = await b.newContext({ viewport: { width: c.w, height: 900 } }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(c.k + ': ' + e.message));
    await p.addInitScript(seed, { liab: c.liab, theme: c.theme });
    await p.goto(require('./lib/vi').FILE_URL); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => { showTab('assets'); const lb = document.querySelector('.subtab-btn[onclick*="liabilities"]'); showSubtab('assets', 'liabilities', lb); }); await p.waitForTimeout(300);
    await p.evaluate(() => { showTab('overview'); updateKPIs(); renderSummaryCards(); drawChart(); if (!_sidebarOpen) toggleSidebar(); }); await p.waitForTimeout(700);
    const r = await p.evaluate(probe), k = c.k, G = (v) => p.evaluate(x => gbpFmt(x), v);
    const gNw = await G(c.nw), gOwn = await G(c.own), gVal = await G(c.val), gDebt = await G(3000), full = v => '£' + Math.round(v).toLocaleString('en-GB');
    ok(near(r.nw, c.nw), k + ': computeNetWorth = ' + gNw + ' (' + r.nw + ')');
    ok(near(r.val, c.val) && near(r.assets, c.own) && near(r.debt, 3000), k + ': the item adds ' + gVal + ' to what you own (' + r.val + '), owe is the £3,000 loan only');
    ok(near(r.run, c.run), k + ': running costs so far are still known (' + r.run.toFixed(2) + ') but do not come off net worth');
    ok(r.kpi.nw === gNw && r.kpi.assets === gOwn && r.kpi.debt === gDebt && r.kpi.liab === gVal, k + ': KPI tiles agree ' + JSON.stringify(r.kpi));
    ok(r.sb.nw === gNw && r.sb.assets === gOwn && r.sb.debt === gDebt, k + ': sidebar net worth, assets and debt agree (' + r.sb.nw + ', ' + r.sb.assets + ', ' + r.sb.debt + ')');
    ok(near(r.n3.assets, c.own) && near(r.n3.debt, 3000) && Math.round(r.n3.net) === c.nw && r.n3.read.indexOf('Own ' + full(c.own) + ' · Owe ' + full(3000) + ' · Net worth ' + full(c.nw)) >= 0, k + ': 3D net worth line: ' + r.n3.read);
    ok(!/running/.test(r.n3.cols) && (c.val > 0 ? /liabval/.test(r.n3.cols) : true), k + ': 3D columns have no running-costs block below the line (' + r.n3.cols + ')');
    const owe = r.sb.sec.find(s => /What you owe/.test(s[0])), lia = r.sb.sec.find(s => /^Liabilities$/.test(s[0]));
    ok(owe && owe[1].length === 1 && /Car loan/.test(owe[1][0]) && !owe[1].some(x => /Running costs|Van|^\D*Car\D*£/.test(x) && !/Car loan/.test(x)), k + ': sidebar "What you owe" lists the Debt tracker only ' + JSON.stringify(owe));
    if (c.liab.length) ok(lia && lia[1].some(x => x.indexOf(c.liab[0].name) >= 0 && x.indexOf(gVal) >= 0), k + ': sidebar has its own Liabilities section with the item at ' + gVal + ' ' + JSON.stringify(lia));
    else ok(!lia, k + ': no Liabilities section in the sidebar when there are none');
    ok(r.card.total === gOwn && (c.val > 0 ? r.card.labels.includes('Liabilities') : !r.card.labels.includes('Liabilities')), k + ': Overview Assets card total ' + r.card.total + ' and it lists Liabilities when they have value ' + JSON.stringify(r.card.labels));
    ok(near(r.chartDebt, 3000) && near(r.fcDebt, 3000), k + ': the chart and forecast debt line is the Debt tracker only (' + r.chartDebt + ', ' + r.fcDebt + ')');
    ok(r.snaps === JSON.stringify([{ month: '2026-01', nw: 1234, debt: 4321, liab: 600, income: 0 }]), k + ': an old snapshot stays as recorded');
    ok(JSON.stringify(r.saved.map(l => Object.keys(l).filter(x => x !== 'addedDate' && x !== 'depRate' && x !== 'runningCost').sort())) === JSON.stringify(c.liab.map(l => Object.keys(l).filter(x => !['ageDays', 'addedDate', 'depRate', 'runningCost'].includes(x)).sort())), k + ': saved items keep their own fields');
    ok(r.subTotal === gVal && /Counts towards net worth/.test(r.panelText) && !/\bowe(d|s)?\b/i.test(r.panelText), k + ': Liabilities total "Counts towards net worth: ' + r.subTotal + '", never says owed');
    ok(/Share Tech Mono/.test(r.totalFont), k + ': the small total is Share Tech Mono (under 18 px)');
    ok(r.tiles.length === c.liab.length && r.tiles.every(x => /Loses value, has running costs, earns no income/.test(x)), k + ': each item says it loses value, has running costs and earns no income');
    ok(r.tileVal.length === c.liab.length && r.tileVal.every(x => x !== r.red), k + ': item values are not drawn in the debt red');
    if (c.run > 0) ok(/£150\/mo/.test(r.kpi.liabSub), k + ': the KPI tile shows the running cost as a monthly cost (' + r.kpi.liabSub + ')');
    if (c.w === 390) ok(r.hScroll <= 0, k + ': no sideways scroll');
    if (!c.liab.length) ok(/no liabilities/i.test(r.liabNext), k + ': the empty Liabilities card says none are tracked');
    else ok(!/no liabilities tracked/i.test(r.liabNext), k + ': the Liabilities card does not claim none are tracked (' + r.liabNext + ')');
    ok(!/NaN|Infinity/.test(JSON.stringify(r.kpi) + JSON.stringify(r.sb) + r.n3.read + r.panelText), k + ': no NaN on screen');
    await ctx.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.join('|'));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
