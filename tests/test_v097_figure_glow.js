// v0.97 (Pedro, v0.96 review nit a): dashboard figures carry no glow or text-shadow (brand rule). Run: node tests/test_v097_figure_glow.js
const vi = require('./lib/vi');
const routeThree = require('./three_route');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  for (const th of ['dark', 'light']) for (const w of [390, 1100]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); await routeThree(ctx);
    const p = await ctx.newPage();
    await p.addInitScript((tt) => { localStorage.setItem('vi-theme', tt); localStorage.setItem('vi_declined_demo', 'true'); }, th);
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    for (const tab of ['overview', 'debt', 'biz']) {
      await p.evaluate((t) => showTab(t), tab); await p.waitForTimeout(900);
      const r = await p.evaluate(() => { const els = [...document.querySelectorAll('.ov-kpi-val')].filter((e) => e.offsetParent); return { n: els.length, bad: els.filter((e) => getComputedStyle(e).textShadow !== 'none').map((e) => (e.id || e.className) + ':' + getComputedStyle(e).textShadow.slice(0, 40)) }; });
      ok(r.n > 0 && r.bad.length === 0, th + ' ' + w + ' ' + tab + ': ' + r.n + ' figure(s), none with a text-shadow ' + JSON.stringify(r.bad));
    }
    await ctx.close();
  }
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
