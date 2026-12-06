// v0.97 (Pedro, v0.96 review nit b): no visible label renders under the 10.5 px type floor, on the tabs and footer Pedro measured. Run: node tests/test_v097_type_floor.js
const vi = require('./lib/vi');
const routeThree = require('./three_route');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const TABS = ['overview', 'house', 'budget', 'assets', 'debt', 'biz', 'roadmap'];
(async () => {
  const b = await chromium.launch();
  for (const th of ['dark', 'light']) for (const w of [390, 1100]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); await routeThree(ctx);
    const p = await ctx.newPage();
    await p.addInitScript((tt) => { localStorage.setItem('vi-theme', tt); localStorage.setItem('vi_declined_demo', 'true'); }, th);
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    const seen = {};
    for (const tab of TABS) {
      await p.evaluate((t) => { try { showTab(t); } catch (e) {} }, tab); await p.waitForTimeout(700);
      const bad = await p.evaluate(() => {
        const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n; (n = w.nextNode());) {
          const t = n.textContent.trim(); if (t.length < 2) continue; const e = n.parentElement; if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
          if (e.closest('svg,script,style,canvas,[hidden]')) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
          const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
          const fs = parseFloat(cs.fontSize); if (fs < 10.49) out.push(fs.toFixed(1) + ' ' + (e.id ? '#' + e.id : '') + '.' + String(e.className).split(' ')[0] + ' "' + t.slice(0, 28) + '"');
        } return out; });
      bad.forEach((x) => { seen[x] = 1; });
    }
    const list = Object.keys(seen);
    ok(list.length === 0, th + ' ' + w + 'px: no text under 10.5 px (' + list.length + ' found) ' + list.slice(0, 12).join(' | '));
    await ctx.close();
  }
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
