// v0.97 House Builder head on a phone (owner, 2 Dec 2026 words; Option C picked 6 Dec 2026 via the exec assistant): the title is "Home builder"
// alone at every level, "Powered by Laymora" under it (smaller frame), and under 600 px the Level pills are a one-line swipe row: the selected pill
// whole, the next one cut off, chevrons only on a side with more to scroll, swipe only pans, a tap still selects. From 600 px all three share one row.
// Run: node tests/test_v097_hb_phone_head.js
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = ([theme, lv]) => {
  localStorage.setItem('vi-theme', theme); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('ht3', JSON.stringify(Object.assign({ saved: 8500, target: 240000, houseType: 'terraced', depositPct: 20, deposits: [] }, lv === 2 ? { houseMode: 'purchased', viewLevel: 2 } : {})));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const theme of ['dark', 'light']) for (const w of [344, 390, 599, 600, 690, 820, 1100]) for (const lv of [1, 2]) {
    const T = (theme === 'dark' ? 'Night' : 'Daylight') + ' ' + w + ' Level ' + lv + ': ';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 700, hasTouch: w < 700, reducedMotion: 'reduce' });
    await routeThree(ctx); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(seed, [theme, lv]);
    await p.goto(INDEX); await p.waitForTimeout(1500); await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => showTab('house')); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const R = (e) => { const x = e.getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, b: x.bottom, w: x.width, h: x.height }; };
      const h = document.getElementById('hb-title'), pw = document.querySelector('.hb-powered'), row = document.getElementById('hb-levels'), pills = [...row.querySelectorAll('.hb-lv')];
      const on = row.querySelector('.hb-lv.on'), chL = document.querySelector('.hb-lv-chev.l'), chR = document.querySelector('.hb-lv-chev.r');
      const vis = (e) => !!e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && !e.hidden;
      return { title: h.textContent.replace(/\s+/g, ' ').trim(), titleFs: parseFloat(getComputedStyle(h).fontSize), pwTxt: pw.textContent.trim(), pwH: R(pw).h, pwW: R(pw).w, pwFs: parseFloat(getComputedStyle(pw).fontSize),
        n: pills.length, oneRow: Math.max(...pills.map(x => R(x).t)) - Math.min(...pills.map(x => R(x).t)) <= 2, ox: getComputedStyle(row).overflowX, rowW: R(row).w, sw: row.scrollWidth, cw: row.clientWidth,
        pillH: Math.max(...pills.map(x => R(x).h)), onL: on && R(on).l - R(row).l, onR: on && R(row).r - R(on).r, clipTxt: pills.some(x => x.scrollWidth > x.clientWidth + 1),
        rowL: R(row).l, rowR: R(row).r, pl: pills.map(x => [R(x).l, R(x).r]), chL: vis(chL), chR: vis(chR), chPe: chL && getComputedStyle(chL).pointerEvents, scrollLeft: row.scrollLeft,
        gaps: pills.slice(1).map((x, i) => R(x).l - R(pills[i]).r), sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, em: !!document.getElementById('hb-title-em'), fs: pills.map(x => parseFloat(getComputedStyle(x).fontSize)) };
    });
    ok(r.title === 'Home builder' && !r.em, T + 'title is "Home builder" alone (' + r.title + ')');
    ok(r.pwTxt === 'Powered by Laymora' && r.pwFs >= 10.5 && r.pwFs <= 12, T + 'short Laymora line, ' + r.pwFs + ' px (' + r.pwTxt + ')');
    ok(r.titleFs > (w < 600 ? 24 : 30) - 0.1 && r.titleFs >= 1.6 * r.pwFs, T + 'title is clearly larger than the Laymora line (' + r.titleFs + ' vs ' + r.pwFs + ')');
    ok(r.n === 3 && r.oneRow, T + 'three pills on one row');
    ok(!r.sideways, T + 'page has no sideways scroll');
    if (w < 600) {
      ok(/auto|scroll/.test(r.ox) && r.sw > r.cw + 4, T + 'the row is a carousel (' + r.ox + ', ' + r.sw + ' > ' + r.cw + ')');
      ok(r.onL >= -1 && r.onR >= -1 && !r.clipTxt, T + 'the selected pill is whole (' + Math.round(r.onL) + ',' + Math.round(r.onR) + ')');
      ok(r.pillH <= 44, T + 'pills are one line high (' + Math.round(r.pillH) + ' px)');
      const cutRight = r.pl.some(x => x[0] < r.rowR - 8 && x[1] > r.rowR + 4), cutLeft = r.pl.some(x => x[1] > r.rowL + 8 && x[0] < r.rowL - 4);
      ok(lv === 1 ? cutRight : (cutLeft || cutRight), T + 'a neighbouring pill is partly cut off at an edge (' + (cutLeft ? 'left ' : '') + (cutRight ? 'right' : '') + ')');
      ok(r.chR === (r.scrollLeft + r.cw < r.sw - 4) && r.chL === (r.scrollLeft > 3), T + 'chevrons show only on a side with more to scroll (L ' + r.chL + ', R ' + r.chR + ')');
      ok(r.chPe === 'none', T + 'chevrons are indicators only: a swipe pans, they do not take taps');
    } else {
      ok(r.sw <= r.cw + 1 && !r.chL && !r.chR, T + 'all three pills in one row, no carousel, no chevrons');
      ok(r.gaps.every(g => g >= (w < 680 ? 6 : 12)), T + 'pill gaps stay (' + r.gaps.map(Math.round).join(',') + ')');
    }
    if (w < 600 && lv === 1 && theme === 'dark') {
      // swipe pans, a tap still selects Level 2, then the title stays and the row scrolls to Level 2
      await p.evaluate(() => { document.getElementById('hb-levels').scrollLeft = 9999; }); await p.waitForTimeout(300);
      const e = await p.evaluate(() => { const row = document.getElementById('hb-levels'); return { v: hbView(), chR: !!document.querySelector('.hb-lv-chev.r') && getComputedStyle(document.querySelector('.hb-lv-chev.r')).display !== 'none', chL: getComputedStyle(document.querySelector('.hb-lv-chev.l')).display !== 'none' }; });
      ok(e.v === 1 && e.chL && !e.chR, T + 'panning to the end changes no level, shows the left chevron only');
      await p.evaluate(() => { document.querySelectorAll('#hb-levels .hb-lv')[2].click(); }); await p.waitForTimeout(200);
      ok(await p.evaluate(() => hbView()) === 1, T + 'Level 3 stays locked on tap');
    }
    await ctx.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' '));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
