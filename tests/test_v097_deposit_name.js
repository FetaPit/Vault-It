// v0.97 fixes (queue: "Sync banner covers the Feedback button on phones", 1 Dec 2026).
// Deposit account tile shows the bank name in full from 390 to 1100 px
// Run: node tests/test_v097_deposit_name.js
const vi = require('./lib/vi');
const routeThree = require('./three_route');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  for (const th of ['dark', 'light']) for (const w of [390, 481, 520, 560, 599, 600, 820, 1100]) {
    const t = 'deposit tile ' + th + ' ' + w + 'px';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); await routeThree(ctx);
    const p = await ctx.newPage();
    await p.addInitScript((tt) => { localStorage.setItem('vi-theme', tt); localStorage.setItem('vi_declined_demo', 'true'); }, th);
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => showTab('house')); await p.waitForTimeout(1800);
    const names = ['Nationwide', 'Hargreaves Lansdown', 'Santander'];
    const r = await p.evaluate((names) => {
      const out = { cut: [], sideBySide: false };
      for (const nm of names) {
        state.depAcct = { type: 'lisa_cash', name: nm, rate: 4.5 }; hbRenderHUD();
        const da = document.querySelector('#hb-hud .hb-twin .hb-dacct'); if (!da) { out.cut.push('no tile'); continue; }
        const b = da.querySelector('.hb-da-txt b'); if (!b) { out.cut.push('no name'); continue; }
        const cs = getComputedStyle(b); const clipped = b.scrollWidth > b.clientWidth + 1 && /hidden|clip/.test(cs.overflowX) && cs.whiteSpace === 'nowrap'; const lines = Math.round(b.getBoundingClientRect().height / parseFloat(cs.lineHeight === 'normal' ? parseFloat(cs.fontSize) * 1.3 : cs.lineHeight));
        if (clipped || b.textContent.trim() !== nm) out.cut.push(nm + ' clipped at ' + b.clientWidth + 'px');
      }
      return out;
    }, names);
    const rOld = await p.evaluate(() => {
      const da = document.querySelector('#hb-hud .hb-twin .hb-dacct'); if (!da) return null;
      const cut = []; da.querySelectorAll('*').forEach((e) => { if (e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1) { const o = getComputedStyle(e).overflow + getComputedStyle(e).textOverflow; if (/ellipsis|hidden/.test(o)) cut.push(e.textContent.trim().slice(0, 30)); } });
      return { cut, sideBySide: da.getBoundingClientRect().right <= document.querySelector('#hb-hud .hb-twin .hb-pg-tl').getBoundingClientRect().left + 1 };
    });
    ok(r && r.cut.length === 0, t + ': no text in the Deposit account tile is cut off (' + JSON.stringify(r) + ')');
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
