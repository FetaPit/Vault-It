// v0.96 round 2, items 47 to 52 (owner, 1 Dec 2026; Pedro's plan docs/briefs/v096-round2-plan.md): the House Builder heading drops the
// "Vault-It · House Builder" eyebrow; the title reads "Let's build your new home" at Level 1 and "Let's build your equity" at Level 2; under it a
// small "Powered by Vault-It's Laymora engine" line with the three-brick L mark (vi-laymora), at 10.5 to 12 px and AA in both themes.
// Run: node tests/test_v096r2_house_heading.js   (VI_INDEX=/path/to/index.html tests another copy)
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const parse = c => { const m = String(c).match(/[\d.]+/g); return m ? { r: +m[0], g: +m[1], b: +m[2], a: m[3] == null ? 1 : +m[3] } : null; };
const lum = c => [c.r, c.g, c.b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const seed = ([theme, mode]) => {
  localStorage.setItem('vi-theme', theme); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('ht3', JSON.stringify(Object.assign({ saved: 8500, target: 240000, houseType: 'terraced', depositPct: 20, deposits: [] }, mode === 2 ? { houseMode: 'purchased', viewLevel: 2 } : {})));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const theme of ['dark', 'light']) for (const w of [390, 820, 1100]) for (const lv of [1, 2]) {
    const T = (theme === 'dark' ? 'Night' : 'Daylight') + ' ' + w + ' Level ' + lv + ': ';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 700, hasTouch: w < 700, reducedMotion: 'reduce' });
    await routeThree(ctx); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(seed, [theme, lv]);
    await p.goto(INDEX); await p.waitForTimeout(1500); await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => showTab('house')); await p.waitForTimeout(900);
    const r = await p.evaluate(() => { const pg = document.getElementById('tab-house'), h = document.getElementById('hb-title'), pw = document.querySelector('.hb-powered');
      const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; el = el.parentElement; } return 'rgb(255, 255, 255)'; };
      return { eyebrow: /Vault-It\s*·\s*House Builder/.test(pg.textContent), old: /Build Your|Every pound saved builds your future/.test(pg.textContent), title: h && h.textContent.replace(/\s+/g, ' ').trim(),
        line: pw && pw.textContent.trim(), fs: pw && parseFloat(getComputedStyle(pw).fontSize), col: pw && getComputedStyle(pw).color, bg: pw && bgOf(pw),
        use: !!(pw && pw.querySelector('use[href="#vi-laymora"]')), sym: !!document.getElementById('vi-laymora'), lay: pw && pw.querySelector('svg').getBoundingClientRect().width,
        sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; });
    ok(!r.eyebrow && !r.old, T + 'no "Vault-It · House Builder" eyebrow, no old title or sub line');
    ok(r.title === (lv === 2 ? "Let's build your equity" : "Let's build your new home"), T + 'the title follows the level (' + r.title + ')');
    ok(r.line === "Powered by Vault-It's Laymora engine" && r.fs >= 10.5 && r.fs <= 12, T + 'the Laymora line reads exactly, ' + r.fs + ' px');
    const c = cr(parse(r.col), parse(r.bg)); ok(c >= 4.5, T + 'the Laymora line is AA (' + c.toFixed(2) + ':1, ' + r.col + ' on ' + r.bg + ')');
    ok(r.use && r.sym && r.lay >= 17 && r.lay <= 21, T + 'the four-brick L mark shows (batch B, 1 Dec 2026) (' + r.lay + ' px)');
    ok(!r.sideways, T + 'no sideways scroll');
    await ctx.close();
  }
  ok(!errs.length, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack || e); process.exit(1); });
