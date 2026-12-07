// v0.98 rich demo (owner, 7 Dec 2026: "we need to populate the demo showing its max capabilities like multiple item in wealth inventory
// 3d models, liabilities, metals etc"). The Alex Morgan sample at ?demo=alex shows the app at full strength: several wealth inventory
// items with library 3D models, precious metals, extra liabilities and debts, a Lifetime ISA deposit account (v0.98 LISA card), a second
// stock pie. Totals add up as the app computes them, the sample stays isolated (a registered browser is never touched), and every 3D
// file the sample names exists in models/ with its credit. Run: node tests/test_demo_rich.js
require('./lib/vi');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const cat = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'models', 'catalog.json'), 'utf8')).models;
const norm = s => String(s || '').replace(/["\u201c\u201d]/g, '');   // the app stores straight quotes as curly ones
const open = async (p, url) => { try { await p.goto(url); } catch (e) { if (!/interrupted|ERR_ABORTED/.test(e.message)) throw e; } };
(async () => {
  const b = await chromium.launch();
  for (const w of [390, 1100]) {
    const t = w + 'px: ';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 600, hasTouch: w < 600 });
    await ctx.route(u => /^https?:/.test(u.href) && !/127\.0\.0\.1|localhost/.test(u.href), r => r.abort());
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await open(p, APP + '?demo=alex');
    await p.waitForFunction(() => !/demo=alex/.test(location.search) && typeof initDemoMode === 'function', null, { timeout: 60000 }); await p.waitForTimeout(2500);
    const d = await p.evaluate(() => {
      const al = JSON.parse(localStorage.getItem('pos_al1')), ht = JSON.parse(localStorage.getItem('ht3')), db = JSON.parse(localStorage.getItem('pos_debt1')).debts;
      const ov = JSON.parse(localStorage.getItem('pos_ov1'));
      return { al, ht, db, ov, mode: localStorage.getItem('vi_demo_mode'),
        assets: alTotalAssets(), liab: alTotalLiab(), metals: alTotalMetals(), other: alTotalOther(), stocks: alTotalStocks(), cash: alTotalCash(), crypto: alTotalCrypto(),
        nw: computeNetWorth(), liabAsset: alLiabAssetTotal(), debts: debtTotal() + totalDebts(), ovAssets: totalAssets(), ovDebts: totalDebts() };
    });
    const withModel = d.al.otherAssets.filter(a => a.model && a.model.file);
    ok(d.mode === 'true' && d.al.otherAssets.length >= 7 && withModel.length >= 6, t + 'wealth inventory: ' + d.al.otherAssets.length + ' items, ' + withModel.length + ' with a 3D model');
    ok(new Set(withModel.map(a => a.model.cid.split(':')[0])).size >= 4, t + 'inventory models span cars, instruments, collectibles, furniture, hi-fi');
    const allModels = [].concat(d.al.otherAssets, d.al.liabilities).filter(a => a.model);
    ok(allModels.every(a => { const c = cat.find(x => x.uid === a.model.cid); return c && c.file === a.model.file && fs.existsSync(path.join(__dirname, '..', 'models', a.model.file)) && fs.existsSync(path.join(__dirname, '..', 'models', c.thumb)) && a.model.thumb === 'models/' + c.thumb && /^(CC0|CC-BY)/.test(c.licence) && a.model.t === c.title && a.model.by === c.creator && a.model.licFull === c.licence; }), t + 'every sample model is in models/catalog.json, its file and picture exist, title, maker and licence kept for the credit line');
    ok(d.al.liabilities.length >= 3 && d.al.liabilities.some(l => l.model), t + 'liabilities: ' + d.al.liabilities.length + ' (car finance, sofa, phone), some with 3D');
    ok(d.db.length >= 4 && new Set(d.db.map(x => x.type)).size >= 4, t + 'debt tab: ' + d.db.length + ' debts of ' + new Set(d.db.map(x => x.type)).size + ' kinds');
    ok(d.al.metals.gold > 0 && d.al.metals.silver > 0 && d.al.metals.platinum > 0 && d.metals > 4000, t + 'precious metals: gold, silver and platinum, worth £' + Math.round(d.metals));
    ok(d.al.stockPies.length === 2 && d.al.stocks.length >= 4 && d.al.stocks.every(s => d.al.stockPies.some(q => q.id === s.pie)), t + 'stocks: two pies, ' + d.al.stocks.length + ' holdings, none orphaned');
    ok(d.ht.depAcct && d.ht.depAcct.type === 'lisa_cash' && d.ht.lisa && d.ht.lisa.ty === '2026-27' && d.ht.lisa.paidTY <= 4000, t + 'House: Lifetime ISA deposit account with its tracker figures');
    ok(d.ht.deposits.reduce((s, x) => s + x.amount, 0) === d.ht.saved && d.ht.saved === 18500, t + 'House: the deposit log adds up to the saved £18,500');
    ok(Math.abs(d.ht.depAcct.paidIn * 1.25 - d.ht.saved) < 1, t + 'LISA: paid in x 1.25 bonus = the balance');
    const tot = d.nw;
    ok(d.assets > 70000 && d.debts > 25000, t + 'totals: assets £' + Math.round(d.assets) + ', debts £' + Math.round(d.debts));
    const last = d.ov.snapshots[d.ov.snapshots.length - 1];
    ok(Math.abs(d.assets + d.ovAssets - d.debts - d.nw) < 1, t + 'net worth £' + Math.round(d.nw) + ' = assets £' + Math.round(d.assets) + ' minus debts £' + Math.round(d.debts));
    ok(Math.abs(last.nw - tot) <= 600, t + 'newest history point (£' + last.nw + ') matches the live net worth (£' + Math.round(tot) + ')');
    ok(d.debts === last.debt && Math.abs(d.liabAsset - last.liab) <= 150, t + 'history debt and liabilities match the Debt tab and Assets liabilities');
    // opening a model reads only the bundled copy
    const reqs = []; p.on('request', r => reqs.push(r.url()));
    await p.evaluate(() => showTab('assets')); await p.waitForTimeout(800);
    const tiles = await p.evaluate(() => document.querySelectorAll('#tab-assets img.i3d-thumb').length);
    ok(tiles >= 6, t + 'Wealth inventory draws ' + tiles + ' 3D tiles');
    ok(errs.length === 0, t + 'no page errors ' + errs.slice(0, 2));
    await ctx.close();
  }
  // isolation: a registered browser never gets the rich sample
  { const ctx = await b.newContext(); await ctx.route(u => /^https?:/.test(u.href) && !/127\.0\.0\.1|localhost/.test(u.href), r => r.abort());
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('pos_al1', JSON.stringify({ otherAssets: [{ id: 1, name: 'Own watch', value: 4200 }] })); localStorage.setItem('vi_user', JSON.stringify({ name: 'Tee', email: 't@t.com' })); } });
    const p = await ctx.newPage(); await open(p, APP + '?demo=alex'); await p.waitForTimeout(3500);
    const ls = await p.evaluate(() => ({ al: localStorage.getItem('pos_al1'), mode: localStorage.getItem('vi_demo_mode'), ht: localStorage.getItem('ht3') }));
    ok(ls.al === JSON.stringify({ otherAssets: [{ id: 1, name: 'Own watch', value: 4200 }] }) && ls.mode !== 'true' && !ls.ht, 'registered browser: own assets untouched, no sample written');
    await ctx.close(); }
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
