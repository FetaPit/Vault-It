// v0.96 round 2, Cash flow 3D labels (owner, 30 Nov night, items 45 and 46): every label carries its category icon (16 px) and the labels
// are slightly larger at the normal view; a zoomed view keeps its size. Same at every width and in both themes.
// Run: node tests/test_v096r2_cashflow_labels.js
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = (a) => {
  localStorage.setItem('vi-theme', a.theme); localStorage.setItem('vi_view', 'advanced'); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  const e = (id, n, amt, type) => ({ id, name: n, amount: amt, type });
  localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ id: 1, name: 'Salary', amount: 3200, cat: 'salary' }], snapshots: [],
    expenses: [e(3, 'Rent', 900, 'ce'), e(4, 'Tesco', 300, 've'), e(5, 'Netflix', 40, 'cn'), e(6, 'Takeaway', 120, 'vn'), e(7, 'Emergency fund', 200, 'sv'), e(8, 'ISA', 250, 'iv')] }));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, theme] of [[390, 'light'], [820, 'dark'], [1100, 'light'], [390, 'dark']]) {
    const t = w + 'px ' + theme + ': ';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', colorScheme: theme === 'light' ? 'light' : 'dark' }); await routeThree(ctx);
    const p = await ctx.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => errs.push(t + e.message));
    await p.addInitScript(`(${seed.toString()})(${JSON.stringify({ theme })})`);
    await p.goto(INDEX); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#tester-welcome{display:none!important}' });
    await p.evaluate(() => { showTab('overview'); document.getElementById('cf3d-stage').scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(1500);
    const read = () => p.evaluate(() => { const e = bd3d.dashEngine(), f = e.flags(), cw = document.getElementById('cf3d-cv').clientWidth; return { n: f.length, zoom: e.st.zoom, cw, hs: f.filter(x => x.chip).map(x => Math.round(x.chip.h)), icons: f.filter(x => x.chip).every(x => x.icon), drawn: f.filter(x => x.chip).length, ipx: f.filter(x => x.chip).map(x => x.iconPx), nf: (f.find(x => x.style) || { style: {} }).style.nameFont, af: (f.find(x => x.style) || { style: {} }).style.amtFont }; });
    const n0 = await read();
    const want = n0.cw < 520 ? 24 : 22;
    ok(n0.drawn >= n0.n - 1 && n0.icons && n0.ipx.every(v => v === 16), t + 'every drawn label carries its category icon, 16 px, and at most one of ' + n0.n + ' has no room (' + n0.drawn + ' drawn, ' + n0.ipx.join(',') + ')');
    ok(n0.hs.length > 0 && n0.hs.every(h => h === want), t + 'normal view: labels ' + want + ' px high (' + n0.hs.join(',') + ', zoom ' + n0.zoom.toFixed(2) + ')');
    const fsN = parseFloat(n0.nf.match(/(\d+(\.\d+)?)px/)[1]), fsA = parseFloat(n0.af.match(/(\d+(\.\d+)?)px/)[1]);
    ok(fsN === (n0.cw < 520 ? 12.5 : 12) && fsA === (n0.cw < 520 ? 12 : 11.5), t + 'normal view: name ' + fsN + ' px, amount ' + fsA + ' px');
    await p.evaluate(() => { const e = bd3d.dashEngine(); e.zoom(2); }); await p.waitForTimeout(700);
    const z = await read();
    ok(z.zoom > 1.25 && z.hs.length > 0 && z.hs.every(h => h === 19) && parseFloat(z.nf.match(/(\d+(\.\d+)?)px/)[1]) === 11, t + 'zoomed view keeps today\'s size (' + z.hs.join(',') + ', ' + z.nf + ')');
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)), t + 'no sideways scroll');
    await ctx.close();
  }
  ok(!errs.length, 'no page errors (' + errs.slice(0, 2).join(' | ') + ')');
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e); process.exit(1); });
