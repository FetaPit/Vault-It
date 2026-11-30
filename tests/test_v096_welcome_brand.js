// Welcome / onboarding card brand (owner, 30 Nov 2026): the card showed the old dial icon, "VAULT·IT" and "TO VAULT · OWN IT · OUTRIGHT".
//   It must show the nav's mark, the Vault-It wordmark (Vault text colour, It teal, brick hyphen) and the tagline with neon red / gold.
//   Night and Daylight, 320 to 1100 px, no sideways scroll, no old copy anywhere in the source parts.
// Run: node tests/test_v096_welcome_brand.js
require('./lib/vi');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const lum = c => { const m = c.match(/[\d.]+/g).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
(async () => {
  // source guard: old copy and the old dial icon are gone from every part
  const root = path.join(__dirname, '..', 'src', 'app'); const bad = [];
  (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(html|js|css)$/.test(f) && !/\.generated\./.test(f)) { const t = fs.readFileSync(p, 'utf8'); if (/OWN IT . OUTRIGHT|VAULT<span|id="vaultGlow\d*"/i.test(t)) bad.push(path.relative(root, p)); } } })(root);
  ok(!bad.length, 'no old "own it outright" copy, VAULT<span> wordmark or dial icon in src/app ' + bad.join(','));
  const b = await chromium.launch(); const errs = [];
  for (const theme of ['dark', 'light']) for (const w of [320, 390, 1100]) {
    const T = theme + ' ' + w + ': '; const phone = w < 700;
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: phone, hasTouch: phone });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(t => { localStorage.setItem('vi-theme', t); localStorage.setItem('vi_declined_demo', 'true'); }, theme);
    await p.goto(APP); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#login-overlay,#sync-banner,#trial-banner{display:none!important}' });
    const r = await p.evaluate(() => {
      const h = document.querySelector('#welcome-overlay .welcome-head'); if (!h) return null;
      const vis = e => { if (!e) return false; const s = getComputedStyle(e), b = e.getBoundingClientRect(); return s.display !== 'none' && b.width > 0 && b.height > 0; };
      const wm = h.querySelector('.wm'), mark = h.querySelector('.vi-mark'), tag = h.querySelector('.welcome-tag');
      const night = mark && mark.querySelector('.vi-mark-night'), day = mark && mark.querySelector('.vi-mark-day');
      const cs = (e, k) => getComputedStyle(e)[k];
      const red = h.querySelector('.vi-neon-red'), home = h.querySelector('.vi-neon-gold');
      return { text: h.innerText, oldSvg: !!h.querySelector('#vaultGlow'), wmVis: vis(wm), markVis: vis(night) || vis(day), markDay: vis(day), markNight: vis(night),
        wmFont: wm && cs(wm, 'fontFamily'), vaultCol: wm && cs(wm, 'color'), itCol: wm && cs(wm.querySelector('b'), 'color'), dotVis: wm && vis(wm.querySelector('.dot')),
        tagText: tag && tag.textContent, tagVis: vis(tag), tagCol: tag && cs(tag, 'color'), redCol: red && cs(red, 'color'), homeCol: home && cs(home, 'color'),
        redT: red && red.dataset.t, homeT: home && home.dataset.t, ticks: !!h.querySelector('.vi-mark .ticks'), navTicks: !!document.querySelector('#topnav .vi-mark .ticks'), badge: /Vault-It Pioneer/i.test(h.innerText),
        bg: cs(document.querySelector('#welcome-overlay .welcome-box'), 'backgroundColor'), over: document.documentElement.scrollWidth - innerWidth, wmW: wm && wm.getBoundingClientRect().right, vw: innerWidth };
    });
    ok(!!r, T + 'welcome head present'); if (!r) continue;
    ok(!r.oldSvg && !/OWN IT|OUTRIGHT|·IT/i.test(r.text), T + 'no old dial icon or old copy');
    ok(r.wmVis && /Syne/i.test(r.wmFont), T + 'wordmark shown in Syne (' + r.wmFont + ')');
    ok(r.dotVis, T + 'hyphen is the brand brick');
    ok(r.itCol !== r.vaultCol, T + 'It teal, Vault text colour (' + r.itCol + ' vs ' + r.vaultCol + ')');
    ok(r.markVis && (theme === 'light' ? r.markDay : r.markNight), T + 'nav mark shown in the right theme variant');
    ok(r.tagVis && r.tagText === 'Get out of the red and into your home.' && r.redT === 'red' && r.homeT === 'home', T + 'tagline text with red and home spans');
    ok(r.ticks && r.navTicks, T + 'welcome mark and header mark are both the full brand dial mark');
    ok(r.badge, T + 'Pioneer badge kept');
    if (theme === 'light') { ok(ratio(r.tagCol, 'rgb(255,255,255)') >= 4.5 && ratio(r.redCol, 'rgb(255,255,255)') >= 4.5 && ratio(r.homeCol, 'rgb(255,255,255)') >= 4.5, T + 'tagline AA on white'); }
    ok(r.over <= 0 && r.wmW <= r.vw, T + 'no sideways scroll (' + r.over + ')');
    await ctx.close();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join('|'));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
