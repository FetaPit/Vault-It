// Assets sub-tab labels (owner, 29 Nov 2026: "The labels for the assets and liabilities, the font needs to be a lighter weight font and
// centrally aligned to the icons."): each label is Chakra Petch Regular (400, was 600), text-align centre, and shares the icon's centre line
// (icon over label on tablet: same x centre; icon beside label on desktop: same y centre); contrast of the label is at least 4.5:1 in Night
// and Daylight, active and inactive; no sideways scroll. On a phone (under 600 px) the tiles are icon-only by design (E24), so there the
// label is hidden, the aria-label names the tile and the label's style is still the new one.
// Run: node tests/test_asset_tab_labels.js
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const SUBS = ['cash', 'stocks', 'metals', 'other', 'crypto', 'liabilities'];
const HIDE = '#welcome-overlay,#login-overlay,#sync-banner,#pro-offer-modal,#trial-banner,#tester-welcome,#vi-fb-nudge,#demo-chip,#pwa-install-banner{display:none!important}';
// Measure every tile with `sub` active: geometry, style, and the label's contrast against what is really behind it (backgrounds of the
// span and its ancestors composited over each other, read back from a canvas so any colour syntax works).
const measure = sub => {
  showSubtab('assets', sub, document.querySelector('.subtab-btn[data-sub=' + sub + ']'));
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const px = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (f, b) => [0, 1, 2].map(i => f[i] * f[3] + b[i] * (1 - f[3])).concat([1]);
  const lum = c => { const l = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
  return [...document.querySelectorAll('#assets-page .subtab-btn')].map(bt => {
    const s = bt.querySelector('span'), i = bt.querySelector('svg'), cs = getComputedStyle(s), sr = s.getBoundingClientRect(), ir = i.getBoundingClientRect();
    let bg = [255, 255, 255, 1]; const chain = []; for (let e = s; e; e = e.parentElement) chain.unshift(e);
    for (const e of chain) { const c = px(getComputedStyle(e).backgroundColor); if (c[3] > 0) bg = over(c, bg); }
    const fg = over(px(cs.color), bg), L1 = lum(fg), L2 = lum(bg);
    const lines = sr.height / parseFloat(cs.lineHeight);
    return { sub: bt.dataset.sub, active: bt.classList.contains('active'), shown: cs.display !== 'none', fw: cs.fontWeight, ff: cs.fontFamily, ta: cs.textAlign, fs: parseFloat(cs.fontSize), ls: cs.letterSpacing,
      dx: Math.abs((sr.left + sr.width / 2) - (ir.left + ir.width / 2)), dy: Math.abs((sr.top + sr.height / 2) - (ir.top + ir.height / 2)), col: getComputedStyle(bt).flexDirection === 'column', lines,
      cr: (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05), aria: bt.getAttribute('aria-label'), text: s.textContent.trim() };
  });
};
(async () => {
  const b = await chromium.launch();
  for (const theme of ['dark', 'light']) for (const w of [390, 768, 1100]) {
    const phone = w < 600;
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: phone, hasTouch: phone, colorScheme: theme });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(t => { localStorage.setItem('vi-theme', t); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi-tour-done', '1'); }, theme);
    await p.goto(INDEX); await p.waitForTimeout(1500); await p.addStyleTag({ content: HIDE });
    await p.evaluate(() => showTab('assets')); await p.waitForTimeout(500);
    const T = w + ' ' + theme + ': ';
    const all = []; for (const s of SUBS) { all.push(...await p.evaluate(measure, s)); await p.waitForTimeout(150); }
    const act = all.filter(r => r.active), ina = all.filter(r => !r.active);
    ok(all.length === 36 && act.length === 6, T + 'six tiles, each seen active and inactive');
    ok(all.every(r => r.fw === '400'), T + 'every label is weight 400 (' + [...new Set(all.map(r => r.fw))] + ')');
    ok(all.every(r => /Chakra Petch/.test(r.ff) && r.fs >= 10), T + 'label stays Chakra Petch at its size (' + all[0].fs + ' px, spacing ' + all[0].ls + ')');
    ok(all.every(r => r.ta === 'center'), T + 'every label is text-align centre (' + [...new Set(all.map(r => r.ta))] + ')');
    if (phone) ok(all.every(r => !r.shown && r.aria && r.aria.toLowerCase() === r.text.toLowerCase()), T + 'phone tiles are icon-only: label hidden, aria-label names the tile');
    else {
      ok(all.every(r => r.shown), T + 'labels shown');
      const bad = all.filter(r => r.col ? r.dx > 2 : r.dy > 2);
      ok(!bad.length, T + (all[0].col ? 'icon over label: label centre x within 2 px of icon centre x' : 'icon beside label: label centre y within 2 px of icon centre y') + (bad.length ? ' (' + bad.map(r => r.sub + ' dx' + r.dx.toFixed(1) + ' dy' + r.dy.toFixed(1)).join() + ')' : ''));
      if (all[0].col) ok(all.some(r => r.lines > 1.5), T + 'at least one label wraps to two lines, so the centring is exercised');
      const min = Math.min(...all.map(r => r.cr)); const worst = all.find(r => r.cr === min);
      ok(min >= 4.5, T + 'label contrast at least 4.5:1, active and inactive (lowest ' + min.toFixed(2) + ' on ' + worst.sub + (worst.active ? ' active' : ' inactive') + ')');
    }
    const side = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    ok(!side && !errs.length, T + 'no sideways scroll, no page errors' + (errs.length ? ' (' + errs[0] + ')' : ''));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
