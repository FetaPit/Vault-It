// v0.97 fixes (queue: "Sync banner covers the Feedback button on phones", 1 Dec 2026).
// House Builder still-picture footnote stays clear of the tab bar at 390 and 412 px
// Run: node tests/test_v097_still_note.js
const vi = require('./lib/vi');
const routeThree = require('./three_route');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  for (const th of ['dark', 'light']) for (const w of [390, 412]) {
    const t = 'still footnote ' + th + ' ' + w + 'px';
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } }); await routeThree(ctx);
    const p = await ctx.newPage();
    await p.addInitScript((tt) => { localStorage.setItem('vi-theme', tt); localStorage.setItem('vi_declined_demo', 'true');
      const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : gc.call(this, k, ...a); }; }, th);
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => showTab('house')); await p.waitForTimeout(2500);
    const r = await p.evaluate(async () => {
      const cv = document.getElementById('hbStill'), bar = document.querySelector('#topnav .vi-tabs'); if (!cv || !bar) return { cv: !!cv, bar: !!bar };
      const nb = +cv.getAttribute('data-note-bottom') || 14, B = bar.getBoundingClientRect();
      // worst case: the stage foot flush with the bottom edge of the screen
      const C0 = cv.getBoundingClientRect(); window.scrollTo(0, scrollY + C0.bottom - innerHeight); await new Promise((r) => setTimeout(r, 300));
      const C = cv.getBoundingClientRect(), sc = C.height / (cv.height || C.height);
      const noteBase = C.bottom - nb * sc;
      return { cv: true, bar: true, worst: B.top - noteBase, nb };
    });
    ok(r.cv && r.bar && r.worst >= 6, t + ': the footnote baseline stays clear of the tab bar when scrolled to the end (gap ' + Math.round(r.worst) + ' px; ' + JSON.stringify(r) + ')');
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
