// v0.97 (Pedro, v0.96 review nit c): the 18 px red X and the 32 px pills (and the 28 px History, Goals and Snapshots pills, added 6 Dec) have a hit area of at least 44 x 44 px without changing how they look.
// Run: node tests/test_v097_hit_areas.js
const vi = require('./lib/vi');
const routeThree = require('./three_route');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
// measures how far the element's own hit area reaches on each side of it (1 px steps from the middle lines, up to 60 px) and checks the corners of that reach
function PROBE([sel]) {
  const el = document.querySelector(sel); if (!el) return { found: false };
  el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect();
  const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
  const hit = (x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h === el || el.contains(h)); };
  let L = 0, R = 0, T = 0, B = 0;
  while (L < 60 && hit(r.left - L - 1, cy)) L++; while (R < 60 && hit(r.right + R + 1, cy)) R++;
  while (T < 60 && hit(cx, r.top - T - 1)) T++; while (B < 60 && hit(cx, r.bottom + B + 1)) B++;
  const w = r.width + L + R, h = r.height + T + B;
  const corners = [[r.left - L + 1, r.top - T + 1], [r.right + R - 1, r.top - T + 1], [r.left - L + 1, r.bottom + B - 1], [r.right + R - 1, r.bottom + B - 1]];
  const miss = corners.filter(([x, y]) => !hit(x, y)).length;
  return { found: true, w: Math.round(r.width), h: Math.round(r.height), hitW: Math.round(w), hitH: Math.round(h), miss };
}
(async () => {
  const b = await chromium.launch();
  for (const th of ['dark', 'light']) for (const w of [390, 1100]) {
    const t = th + ' ' + w + 'px ';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); await routeThree(ctx);
    const p = await ctx.newPage();
    await p.addInitScript((tt) => { localStorage.setItem('vi-theme', tt); localStorage.setItem('vi_declined_demo', 'true'); }, th);
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => { showTab('assets'); alState.otherAssets = [{ id: 11, name: 'Guitar', value: 1200 }, { id: 12, name: 'Watch', value: 3000 }]; alState.liabilities = [{ id: 13, name: 'Honda Civic', value: 25000, runningCost: 150, depRate: 12 }]; renderAlTab(); });
    for (const [sub, list] of [['other', '#other-assets-list'], ['liabilities', '#liabilities-list']]) {
      await p.evaluate((s) => { showSubtab('assets', s, document.querySelector('.subtab-btn[onclick*="' + s + '"]')); renderAlTab(); }, sub); await p.waitForTimeout(500);
      const r = await p.evaluate(PROBE, [list + ' .wi-del']);
      ok(r.found && r.miss <= 1 && r.w === 18 && r.h === 18 && r.hitW >= 44 && r.hitH >= 44, t + sub + ': red X looks 18 x 18 with a 44 px hit area (' + JSON.stringify(r) + '; one probe corner may fall in the tile\'s rounded corner)');
    }
    await p.evaluate(() => showTab('overview')); await p.waitForTimeout(1200);
    for (const sel of ['#nw3d-fc', '#ov-cf-card .cf-open-btn', '.nw3d-legend-wrap summary', '.nw-more-btns button:nth-child(1)', '.nw-more-btns button:nth-child(2)', '.nw-more-btns button:nth-child(3)']) {
      const r = await p.evaluate(PROBE, [sel]);
      ok(r.found && r.miss === 0 && r.h <= 34 && r.hitH >= 44 && r.hitW >= 44, t + sel + ': pill keeps its look (' + r.h + ' px tall) with a 44 px hit area (' + JSON.stringify(r) + ')');
    }
    await ctx.close();
  }
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
