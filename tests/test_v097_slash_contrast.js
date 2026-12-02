// v0.97 (Pedro, v0.96 review nit d): the teal slash in "11 / 50" (Overview roadmap progress, Wealth Roadmap count) meets WCAG AA (4.5:1) on its tile
// and reads as an accent next to the dark digits in Daylight (at least 3:1 against them). Night keeps AA too. Run: node tests/test_v097_slash_contrast.js
const vi = require('./lib/vi');
const routeThree = require('./three_route');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
function READ(sel) {
  const el = document.querySelector(sel); if (!el || !el.offsetParent) return { found: false };
  const rgb = (s) => { const m = s.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  let bg = { r: 255, g: 255, b: 255 };
  const stack = []; for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.a > 0) stack.push(c); if (c.a >= 1) break; }
  stack.reverse().forEach((c) => { bg = { r: bg.r * (1 - c.a) + c.r * c.a, g: bg.g * (1 - c.a) + c.g * c.a, b: bg.b * (1 - c.a) + c.b * c.a }; });
  const sl = rgb(getComputedStyle(el).color), dg = rgb(getComputedStyle(el.parentElement).color);
  const b = el.parentElement.querySelector('b'); const digit = b ? rgb(getComputedStyle(b).color) : dg;
  return { found: true, onBg: +cr(sl, bg).toFixed(2), vsDigits: +cr(sl, digit).toFixed(2) };
}
(async () => {
  const b = await chromium.launch();
  for (const th of ['dark', 'light']) for (const w of [390, 1100]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); await routeThree(ctx);
    const p = await ctx.newPage();
    await p.addInitScript((tt) => { localStorage.setItem('vi-theme', tt); localStorage.setItem('vi_declined_demo', 'true'); }, th);
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    for (const [tab, sel] of [['overview', '.fr-prog .fr-sl'], ['achievements', '.wr-count .fr-sl']]) {
      await p.evaluate((t) => showTab(t), tab); await p.waitForTimeout(1000);
      const r = await p.evaluate(READ, sel);
      ok(r.found && r.onBg >= 4.5 && (th === 'dark' || r.vsDigits >= 3), th + ' ' + w + ' ' + tab + ': slash is AA on its tile' + (th === 'light' ? ' and reads as an accent beside the digits' : '') + ' ' + JSON.stringify(r));
    }
    await ctx.close();
  }
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
