// v0.7 E18 (owner, 1 Nov: "Build your dream home buttons: smaller, on brand, moved to the bottom of the viewport"; ASK 1 answer: the camera buttons).
// Pedro A3: #hud-bar-house bottom centre, 12 px up, one row; pill (--rail-bg, 1 px teal border, pill radius); buttons drawn 36 px in a 44 px hit area;
// 18 px sprite icons in teal (vi-info, vi-zoom-out, vi-zoom-in, vi-orbit, vi-fullscreen; the reset button was removed and the expand icon is 15% smaller, owner 1 Dec 2026, batch B); no emoji fallbacks; orbit on = teal border + glow;
// nothing over the caption. Run: node tests/test_v07_e18.js
// The teal above is Night's (the browser asks for a dark scheme). Daylight's house stage is "Golden hour lite" (owner, 29 Nov 2026, option C;
// shell/daylight.css): the same pill in the stage's own Daylight teal (--teal-rgb, deep teal ink on paper) with its glow token (--dglow, off),
// so Daylight is checked against those tokens rather than Night's figures.
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright'); const routeThree = require('./three_route');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  for (const [w, scheme] of [[390, 'dark'], [768, 'dark'], [1100, 'dark'], [390, 'light'], [1100, 'light']]) {
    const night = scheme === 'dark';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', colorScheme: scheme }); await routeThree(ctx); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript((sc) => { localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi-theme', sc); }, scheme);   // a saved choice: with none the app now starts in Night whatever the device says (owner, 30 Nov 2026)
    await p.goto(APP + '?bypass=websummit'); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => showTab('house')); await p.waitForFunction(() => window.HB3D && HB3D.viewer && HB3D.viewer.model, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => {
      const sc = document.getElementById('house-scene'), bar = document.getElementById('hud-bar-house'); sc.scrollIntoView(); window.dispatchEvent(new Event('resize'));
      const s = sc.getBoundingClientRect(), br = bar.getBoundingClientRect(), bs = getComputedStyle(bar), bt = [...bar.querySelectorAll('.hud-btn')];
      const rects = bt.map(x => x.getBoundingClientRect()), before = bt.map(x => getComputedStyle(x, '::before'));
      const icons = bt.map(x => { const u = x.querySelector('svg use'); return u ? u.getAttribute('href') : ''; });
      const cap = document.getElementById('hb3d-cap'), cr = cap && cap.offsetParent ? cap.getBoundingClientRect() : null;
      const ob = document.getElementById('hud-orbit-toggle'); ob.classList.add('orbit-active'); const ab = getComputedStyle(ob, '::before');
      return { engine: sc.getAttribute('data-engine'), shown: br.width > 0, cx: Math.abs((br.left + br.width / 2) - (s.left + s.width / 2)), gap: Math.round(s.bottom - br.bottom), h: Math.round(br.height),
        radius: bs.borderRadius, border: bs.borderTopColor, text: bar.textContent.replace(/\s+/g, ''), icons, n: bt.length, tops: [...new Set(rects.map(x => Math.round(x.top)))].length,
        hit: rects.every(x => Math.round(x.width) >= 44 && Math.round(x.height) >= 44), draw: before.every(x => x.width === '36px' && x.height === '36px'),
        ico: bt.every(x => { const v = x.querySelector('svg'), w = v && v.getBoundingClientRect().width; return v && (x.id === 'hud-full' ? Math.abs(w - 15.3) < 0.6 : w === 18); }), orbBorder: ab.borderTopColor, orbShadow: ab.boxShadow,
        theme: document.documentElement.getAttribute('data-theme'), tealRgb: getComputedStyle(sc).getPropertyValue('--teal-rgb').trim(), dglow: getComputedStyle(sc).getPropertyValue('--dglow').trim(), capClear: !cr || cr.bottom <= br.top + 1 || cr.right <= br.left || cr.left >= br.right, side: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
    });
    const t = w + 'px ' + (night ? 'Night' : 'Daylight') + ': ';
    ok(r.theme === (night ? 'dark' : 'light'), t + 'the theme under test (' + r.theme + ')');
    ok(r.shown, t + 'camera bar is visible (engine ' + r.engine + ')');
    ok(r.cx <= 3, t + 'bar centred at the bottom (off by ' + Math.round(r.cx) + ')');
    ok(r.gap >= 11 && r.gap <= 13, t + 'bar sits 12 px up (gap ' + r.gap + ')');
    ok(r.n === 5 && r.tops === 1, t + 'one row of five buttons (the locate button was removed, owner 3 Nov) (' + r.n + ' buttons, ' + r.tops + ' rows)');
    ok(parseFloat(r.radius) >= 20, t + 'pill radius (' + r.radius + ')');
    if (night) ok(/68, ?192, ?185/.test(r.border), t + '1 px teal border (' + r.border + ')');
    const ch = c => (String(c).match(/[\d.]+/g) || []).map(Number), tl = ch(r.tealRgb), same = c => tl.length === 3 && ch(c).slice(0, 3).join() === tl.join(), alpha = c => { const v = ch(c); return v.length > 3 ? v[3] : 1; };
    if (!night) ok(tl.join() !== '68,192,185' && same(r.border) && alpha(r.border) < 1, t + '1 px border in the stage\'s Daylight teal, Golden hour lite (' + r.border + ', --teal-rgb ' + r.tealRgb + ')');
    ok(r.hit && r.draw, t + 'buttons 44 px hit area, 36 px drawn');
    ok(r.ico, t + 'icons 18 px, the expand icon 15% smaller (15.3 px)');
    ok(['#vi-info', '#vi-zoom-out', '#vi-zoom-in', '#vi-orbit', '#vi-fullscreen'].every(h => r.icons.includes(h)) && !r.icons.includes('#vi-reset'), t + 'sprite icons (eye first, no reset, batch B) ' + r.icons.join(','));
    ok(!/[\u{1F300}-\u{1FAFF}✳-➿↺⟳⛶⊕✕✵+−]/u.test(r.text) && r.text === '', t + 'no emoji or glyph fallbacks (text "' + r.text + '")');
    if (night) ok(/68, ?192, ?185/.test(r.orbBorder) && r.orbShadow !== 'none', t + 'orbit on: teal border and glow');
    else ok(same(r.orbBorder) && alpha(r.orbBorder) === 1 && ((r.dglow === 'none') === (r.orbShadow === 'none')), t + 'orbit on: solid Daylight teal border, glow as the stage\'s --dglow (' + r.orbBorder + ', ' + r.orbShadow + ', --dglow ' + r.dglow + ')');
    ok(r.capClear, t + 'caption clear of the bar');
    ok(!r.side && errs.length === 0, t + 'no sideways scroll, no page errors ' + errs.slice(0, 1));
    await ctx.close();
  }
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
