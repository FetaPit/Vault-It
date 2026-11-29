// v0.96 (owner, 29 Nov): "the money viewport needs to be above the account lines to match the other tabs. So should see the
// cash viewport first, and then have the ability to add accounts and add 2 accounts underneath."
// Cash and savings: the 3D stage comes first, then the accounts card (lines and add row), then physical cash; the same
// stage-then-data order as Precious metals. The stage still draws, adding an account works and totals are unchanged.
// Run: node tests/test_v096_cash_viewport_first.js
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const GPU_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-gpu-compositing', '--enable-gpu-rasterization'];
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const SEED = t => `(function(){if(localStorage.getItem('pos_al1'))return;localStorage.setItem('vi-theme','${t}');localStorage.setItem('vi_declined_demo','true');localStorage.setItem('vi_session',JSON.stringify({email:'t@t.com',expiry:Date.now()+1e10}));localStorage.setItem('vi_user',JSON.stringify({name:'T',email:'t@t.com'}));localStorage.setItem('pos_al1',JSON.stringify({cashAccounts:[{id:5,name:'Barclays Savings',type:'Savings',balance:2000,rate:4.5},{id:6,name:'Monzo',type:'Current',balance:340}],stockPies:[],metalPrices:{},crypto:[]}));})();`;
(async () => {
  const b = await chromium.launch({ args: GPU_ARGS }); const errs = [];
  for (const [w, theme] of [[390, 'light'], [1100, 'dark']]) {
    const T = w + ' ' + theme + ': ';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 700, hasTouch: w < 700 }); await routeThree(ctx);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(SEED(theme));
    await p.goto(require('./lib/vi').FILE_URL); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#sync-banner,#pro-offer-modal{display:none!important}' });
    await p.evaluate(() => { showTab('assets'); showSubtab('assets', 'cash', null); }); await p.waitForTimeout(900);
    const pos = await p.evaluate(() => { const top = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; };
      return { stage: top('#cashSceneCard'), name: top('#ca-name'), line: top('#cash-table tr[data-ca]'), phys: top('#pc-card'), sideways: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(pos.stage !== null && pos.stage < pos.name && pos.stage < pos.line, T + 'the cash stage is above the add controls and the first account line ' + JSON.stringify(pos));
    ok(pos.line < pos.phys, T + 'the account lines stay above physical cash');
    ok(!pos.sideways, T + 'no sideways scroll');
    // same order as Precious metals: its stage comes before its data card
    const ord = await p.evaluate(() => { const before = (a, c) => !!(document.querySelector(a).compareDocumentPosition(document.querySelector(c)) & Node.DOCUMENT_POSITION_FOLLOWING);
      return { metals: before('#metalsSceneCard', '#metals-inputs'), cash: before('#cashSceneCard', '#cash-table') && before('#cashSceneCard', '#ca-name') }; });
    ok(ord.metals && ord.cash, T + 'stage-then-data order matches Precious metals ' + JSON.stringify(ord));
    // the stage draws: sample the canvas pixels
    await p.evaluate(() => document.getElementById('cashSceneCard').scrollIntoView({ block: 'center' }));
    await p.waitForFunction(() => window.V3 && V3.cash && V3.cash.root.children.length, null, { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(2500);
    const box = await p.locator('#cashSceneCard canvas').first().boundingBox();
    ok(box && box.width > 200 && box.height > 200, T + 'the stage canvas has a size ' + JSON.stringify(box));
    const png = (await p.screenshot({ clip: { x: box.x, y: box.y, width: box.width, height: box.height }, timeout: 120000 })).toString('base64');
    const px = await p.evaluate(async d => { const im = new Image(); im.src = 'data:image/png;base64,' + d; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const a = g.getImageData(0, 0, c.width, c.height).data, seen = new Set(); for (let i = 0; i < a.length; i += 4 * 37) seen.add((a[i] >> 4) + ',' + (a[i + 1] >> 4) + ',' + (a[i + 2] >> 4)); return seen.size; }, png);
    ok(px > 12, T + 'the stage is not blank (' + px + ' distinct colours sampled)');
    // add an account: totals follow, nothing else moves
    await p.evaluate(() => document.getElementById('ca-name').scrollIntoView({ block: 'center' }));
    const before = await p.evaluate(() => ({ cash: alTotalCash(), n: alState.cashAccounts.length }));
    await p.fill('#ca-name', 'Nationwide ISA'); await p.fill('#ca-bal', '1200'); await p.click('.btn-add-data[onclick="addCashAccount()"]'); await p.waitForTimeout(500);
    const after = await p.evaluate(() => ({ cash: alTotalCash(), n: alState.cashAccounts.length, rows: document.querySelectorAll('#cash-table tr[data-ca]').length, tot: document.getElementById('subtab-total-cash').textContent, saved: JSON.parse(localStorage.getItem('pos_al1')).cashAccounts.length }));
    ok(before.cash === 2340 && after.cash === 3540 && after.n === 3 && after.rows === 3 && after.saved === 3 && after.tot === '£3.5k', T + 'adding an account works and totals follow ' + JSON.stringify(after));
    await ctx.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.join('|'));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
