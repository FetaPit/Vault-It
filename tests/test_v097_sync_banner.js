// v0.97 fixes (queue: "Sync banner covers the Feedback button on phones", 1 Dec 2026).
// Sync banner never covers the Feedback button (390/820/1100, Night and Daylight)
// Run: node tests/test_v097_sync_banner.js
const vi = require('./lib/vi');
const routeThree = require('./three_route');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  for (const th of ['dark', 'light']) for (const w of [390, 820, 1100]) {
    const t = 'banner ' + th + ' ' + w + 'px';
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } }); await routeThree(ctx);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((tt) => { localStorage.setItem('vi-theme', tt); localStorage.setItem('vi_declined_demo', 'true'); }, th);
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => { _pageT0 = 0; window.hasValidSession = () => true; localStorage.setItem('pos_ov1', '{}'); localStorage.removeItem('vi_last_sync'); localStorage.removeItem('vi_demo_mode'); viSyncStatus(); });
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const bn = document.getElementById('sync-banner'), fb = document.getElementById('vi-fb-btn'); if (!bn || !fb) return { bn: !!bn, fb: !!fb };
      const A = bn.getBoundingClientRect(), B = fb.getBoundingClientRect();
      const x = B.left + B.width / 2, y = B.top + B.height / 2; const top = document.elementFromPoint(x, y);
      const hit = !(A.right <= B.left || B.right <= A.left || A.bottom <= B.top || B.bottom <= A.top);
      return { bn: true, fb: true, hit, top: top && (top.id || top.className), reach: !!(top && (top === fb || fb.contains(top))), vis: getComputedStyle(fb).visibility };
    });
    ok(r.bn && r.fb, t + ': banner and Feedback both present');
    ok(r.bn && r.fb && !r.hit && r.reach && r.vis !== 'hidden', t + ': banner does not overlap Feedback and Feedback is the tap target (' + JSON.stringify(r) + ')');
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
