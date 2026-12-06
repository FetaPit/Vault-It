// v0.96 round 2 item 58 (owner, 1 Dec 2026): "cleaner Bitcoin/Crypto icon". The symbol is redrawn in place; nothing touches the 22 box edge.
require('./lib/vi');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 900, height: 900 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); });
  await p.goto(require('./lib/vi').FILE_URL); await p.waitForTimeout(1500);
  const R = await p.evaluate(() => {
    const s = document.getElementById('vi-crypto'); if (!s) return null;
    const html = s.innerHTML, paths = [...s.querySelectorAll('path')];
    const d = [...s.querySelectorAll('path')].map(x => x.getAttribute('d')).join(' ');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.style.cssText = 'position:absolute;width:0;height:0';
    const bad = []; document.body.appendChild(svg);
    paths.forEach(pt => { const c = pt.cloneNode(); svg.appendChild(c); const bb = c.getBBox(); if (bb.x < 2 || bb.y < 2 || bb.x + bb.width > 22 || bb.y + bb.height > 22) bad.push(pt.getAttribute('d')); });
    return { cc: html.includes('currentColor'), sw: html.includes('var(--vi-sw'), bad, n: paths.length, stem: d.includes('M9.6 6.8V17.2'), used: [...document.querySelectorAll('use')].some(u => (u.getAttribute('href') || '').endsWith('#vi-crypto')) || /vi-crypto/.test(document.documentElement.innerHTML.replace(/<symbol id="vi-crypto"[\s\S]*?<\/symbol>/, '')) };
  });
  ok(R, 'symbol vi-crypto exists');
  if (R) { ok(R.cc && R.sw, 'uses currentColor and var(--vi-sw'); ok(R.stem && R.n >= 4, 'single stem, two bowls, ticks'); ok(!R.bad.length, 'every glyph path inside the 2 to 22 box ' + R.bad.join('|')); ok(R.used, 'the symbol is still used by the app'); }
  ok(!errs.length, 'no page errors');
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
