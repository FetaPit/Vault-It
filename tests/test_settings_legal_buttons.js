// Settings > Privacy and usage sharing (owner, 23 Dec 2026, phone check: "The beta terms and privacy notice should look both
// like clickable buttons not one or the other selected."): the Privacy notice and Beta terms buttons are drawn the same.
// Run: node tests/test_settings_legal_buttons.js
require('./lib/vi');
const { chromium } = require('playwright');
const APP = process.env.VI_APP || 'file:///home/user/Vault-It/index.html';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = (o) => {
  localStorage.setItem('vi-theme', o.theme); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', logins: 3 }));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const theme of ['dark', 'light']) for (const w of [390, 1100]) {
    const mob = w < 700;
    const ctx = await b.newContext({ viewport: { width: w, height: mob ? 844 : 900 }, isMobile: mob, hasTouch: mob });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(seed, { theme }); await p.goto(APP); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#sync-banner,#trial-banner,#pro-offer-modal{display:none!important}' });
    await p.evaluate(() => showSettings()); await p.waitForTimeout(400);
    const R = await p.evaluate(() => {
      const bs = [...document.querySelectorAll('#set-privacy .set-btns .set-btn')];
      const st = e => { const c = getComputedStyle(e); return { t: e.textContent.trim(), bg: c.backgroundColor, bd: c.borderColor, col: c.color, primary: e.classList.contains('primary') }; };
      return bs.map(st);
    });
    const tag = theme + ' ' + w + ': ';
    ok(R.length === 2 && /Privacy notice/.test(R[0].t) && /Beta terms/.test(R[1].t), tag + 'two buttons, Privacy notice then Beta terms');
    if (R.length === 2) {
      ok(!R[0].primary && !R[1].primary, tag + 'neither carries the selected "primary" look');
      ok(R[0].bg === R[1].bg && R[0].bd === R[1].bd && R[0].col === R[1].col, tag + 'same background, border and text colour (' + JSON.stringify(R) + ')');
    }
    await ctx.close();
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
