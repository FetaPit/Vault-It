// v0.96 House Builder viewport hint (owner, 29 Nov 2026: "where it says drag orbit, right drag, 2 fingers, pan, scroll, pinch, zoom. Those need to be
// directly under the viewport, but actually increase the size of the viewport and fit them underneath. Then remove Victorian mid-terrace row 47 out of
// 154. Remove that data element because we already have that elsewhere."), plus a QC bug: in Daylight the "Not bought yet? Back to Level 1" button was
// white on white. Checks, at 390 and 1100 px, Night and Daylight, Level 1 and Level 2:
//  - the controls hint (.vp-key) starts at or below the bottom of the viewport (#house-scene) and within 16 px of it, with nothing else between;
//  - the viewport is taller than it was (before: 522 px at 390x900, 675 px at 1100x900) and the page does not scroll sideways;
//  - no "name · row N of M" caption over the scene (#hb3d-cap), while the gold ROW tag, the BRICK # pill, the House type chip and the stats stay;
//  - Daylight: the Back to Level 1 button text is >= 4.5:1 on what is behind it.
// Run: node tests/test_v096_hb_viewport_hint.js   (VI_INDEX=/path/to/index.html tests another copy)
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const BEFORE = { 390: 522, 1100: 675 };   // #house-scene height before this item, in a 900 px high window
const L1 = { saved: 8500, target: 240000, houseType: 'terraced', depositPct: 20, deposits: [{ amount: 8500, date: '01/11/2026' }] };
const L2 = { saved: 20000, target: 320000, houseType: 'semi', depositPct: 20, prices: { terraced: 120000, semi: 320000, detached: 500000, mansion: 1500000, flat: 80000, apartment: 300000 },
  deposits: [{ amount: 20000, date: '30/10/2026' }], houseMode: 'purchased', mortgageActive: true, mortgageBalance: 288000, valuation: 320000, purchase: { price: 320000, deposit: 20000, date: '2026-10-30' } };
const num = c => String(c).match(/[\d.]+/g).map(Number);
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const level of [1, 2]) for (const theme of ['dark', 'light']) for (const w of [390, 1100]) {
    const tag = `L${level} ${theme === 'light' ? 'Daylight' : 'Night'} ${w}px`;
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', colorScheme: theme }); await routeThree(ctx);
    const p = await ctx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([s, t]) => { localStorage.setItem('vi-theme', t); if (localStorage.getItem('ht3')) return; localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' })); localStorage.setItem('vi_pioneer', JSON.stringify({ active: true, email: 't@t.com' })); localStorage.setItem('ht3', JSON.stringify(s)); }, [level === 2 ? L2 : L1, theme]);
    await p.goto(INDEX); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#sync-banner,#pro-offer-modal{display:none!important}' });
    await p.evaluate(() => showTab('house'));
    await p.waitForFunction(() => window.HB3D && HB3D.viewer && HB3D.viewer.model && HB3D.viewer._bDraws > 0, null, { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const box = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height, left: r.left, right: r.right, shown: getComputedStyle(e).display !== 'none' && r.height > 0 }; };
      const cap = document.getElementById('hb3d-cap');
      const key = document.querySelector('#houseSceneCard .vp-key');
      // anything visible between the scene and the hint?
      let between = []; for (let n = document.getElementById('house-scene').nextElementSibling; n && n !== key; n = n.nextElementSibling) { const r = n.getBoundingClientRect(); if (r.height > 0 && getComputedStyle(n).display !== 'none') between.push(n.id || n.className); }
      return { scene: box('#house-scene'), key: key ? box('#houseSceneCard .vp-key') : null, keyTxt: key ? key.textContent : '', between, capTxt: cap ? cap.textContent : null, capShown: cap ? getComputedStyle(cap).display !== 'none' && cap.getBoundingClientRect().height > 0 : false,
        scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, chip: !!document.querySelector('#house-scene .hbt-chip-txt b'), hud: !!document.querySelector('#house-scene .hud-bar'), tag: (document.getElementById('hb3d-rowlabel') || {}).textContent, fs: key ? parseFloat(getComputedStyle(key).fontSize) : 0 };
    });
    ok(r.key && r.key.shown, tag + ': the controls hint is shown (' + (r.keyTxt || '').trim().slice(0, 60) + ')');
    const gap = r.key ? r.key.top - r.scene.bottom : 999;
    ok(gap >= -0.5 && gap <= 16 && r.between.length === 0, tag + ': the hint sits directly under the viewport (gap ' + gap.toFixed(1) + ' px, between: ' + JSON.stringify(r.between) + ')');
    ok(r.key && r.key.left >= r.scene.left - 1 && r.key.right <= r.scene.right + 1, tag + ': the hint is no wider than the viewport');
    ok(r.scene.h > BEFORE[w] + 20, tag + ': the viewport is taller (' + Math.round(r.scene.h) + ' px, was ' + BEFORE[w] + ')');
    ok(r.scrollW <= r.clientW + 1, tag + ': no sideways scroll');
    ok(r.fs >= 10.5, tag + ': the hint type is at least 10.5 px (' + r.fs + ')');
    ok(!/row\s*\d+\s*(of|\/)\s*\d+/i.test(r.capTxt || '') && !/Victorian|terrace|semi|detached/i.test(r.capTxt || ''), tag + ': no house type / row caption over the scene (' + JSON.stringify(r.capTxt) + ')');
    ok(r.chip && r.hud, tag + ': the House type chip and the camera pill stay');
    if (level === 1) ok(/ROW\s*\d+\s*\/\s*\d+/i.test(r.tag || ''), tag + ': the gold ROW tag stays (' + (r.tag || '').replace(/\s+/g, ' ') + ')');
    if (level === 2 && theme === 'light') {
      const t = await p.evaluate(() => { const e = document.querySelector('.hb-undo-btn'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const cs = getComputedStyle(e);
        let bg = null, n = e; while (n && n.nodeType === 1) { const c = getComputedStyle(n).backgroundColor; const m = c.match(/[\d.]+/g); if (m && (m[3] == null || +m[3] > .95)) { bg = c; break; } n = n.parentElement; } return { color: cs.color, bg: bg || 'rgb(255,255,255)', own: cs.backgroundColor }; });
      ok(!!t, tag + ': "Not bought yet? Back to Level 1" is shown');
      if (t) { const c = cr(num(t.color).slice(0, 3), num(t.bg).slice(0, 3)); ok(c >= 4.5, tag + ': Back to Level 1 text contrast ' + c.toFixed(2) + ':1 (text ' + t.color + ' on ' + t.bg + ', own fill ' + t.own + ')'); }
    }
    await ctx.close();
  }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
