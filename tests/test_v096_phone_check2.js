// v0.96 second phone check (owner, 30 Nov 2026 evening, dictated): viewports orbit up and down with one finger; the Dream Home builder's
// side guide gets an arrow and a small info mark, flat against the screen edge and rounded toward the viewport; the house type runs along the
// top of the viewport ("House type", the type in thin gold, then the small circle icon at the right); the house type icons are thinner and more
// detailed, inside the circle, the apartment's left edge drawn, the side terraces and the left semi at 50%; the "Your house" dialog scrolls on a
// phone to its last three types, shows the chosen type's circle ringed teal (no grey card) and the other types at 75%.
// Run: node tests/test_v096_phone_check2.js   (VI_INDEX=/path/to/index.html tests another copy)
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = theme => {
  localStorage.setItem('vi-theme', theme); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi-flag-nw', '1');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  if (localStorage.getItem('ht3')) return;
  localStorage.setItem('ht3', JSON.stringify({ saved: 8500, target: 240000, houseType: 'terraced', depositPct: 20, deposits: [] }));
  localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ id: 1, name: 'Salary', amount: 2400, cat: 'salary' }], expenses: [{ id: 3, name: 'Rent', amount: 700, type: 'ce' }],
    snapshots: [{ month: '2026-10', nw: 6000, debt: 3000, income: 2300 }, { month: '2026-11', nw: 8000, debt: 2500, income: 2400 }] }));
  localStorage.setItem('pos_al1', JSON.stringify({ metals: { gold: 0, silver: 0, platinum: 0, palladium: 0 }, cashAccounts: [{ id: 1, name: 'Savings', type: 'Savings', balance: 3000, rate: 4 }], otherAssets: [], liabilities: [] }));
};

(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (theme, w, h) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    await routeThree(ctx); const p = await ctx.newPage(); p.setDefaultTimeout(120000);
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(`(${seed.toString()})(${JSON.stringify(theme)})`);
    await p.goto(INDEX); await p.waitForTimeout(1500); await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    return p;
  };
  const swipe = async (p, el, dx, dy) => {   // one finger, on the element's centre
    const c = await p.evaluate(s => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, el);
    await p.waitForTimeout(500); const before = await p.evaluate(() => scrollY), cdp = await p.context().newCDPSession(p);
    const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await t('touchStart', c[0], c[1]); for (let i = 1; i <= 10; i++) await t('touchMove', c[0] + dx * i / 10, c[1] + dy * i / 10); await t('touchEnd'); await p.waitForTimeout(400);
    return { before, after: await p.evaluate(() => scrollY) };   // the page's scroll just before and after the drag (the centring above is the test's own)
  };
  for (const theme of ['dark', 'light']) {
    const T = (theme === 'dark' ? 'Night' : 'Daylight') + ': ';
    // 1. one finger tilts: Net worth in 3D (dashboard) and the house builder
    const p = await open(theme, 390, 844);
    await p.evaluate(() => { showTab('overview'); try { nw3d.setMain('3d', true); } catch (e) {} });
    await p.waitForFunction(() => document.querySelector('#nw3d-hero-stage canvas'), null, { timeout: 30000 }).catch(() => {});
    const ta = await p.evaluate(() => getComputedStyle(document.querySelector('#nw3d-hero-stage canvas')).touchAction);
    const img0 = await p.evaluate(() => document.querySelector('#nw3d-hero-stage canvas').toDataURL());
    const sw = await swipe(p, '#nw3d-hero-stage canvas', 0, -160), sy0 = sw.before;
    const sy1 = sw.after, img1 =await p.evaluate(() => document.querySelector('#nw3d-hero-stage canvas').toDataURL());
    ok(ta === 'none', T + 'the dashboard viewport takes every one-finger drag (touch-action ' + ta + ')');
    ok(Math.abs(sy1 - sy0) < 2 && img1 !== img0, T + 'an up and down drag on Net worth in 3D tilts the scene instead of scrolling the page (scroll ' + sy0 + ' -> ' + sy1 + ')');
    // round 2, item 33 (owner, 1 Dec 2026): the Overview cash flow tree map tilts the same way (it shares orbit())
    const cf0 = await p.evaluate(() => { const c = document.querySelector('#cf3d-stage canvas'); return c ? c.toDataURL() : null; });
    const cfs = await swipe(p, '#cf3d-stage canvas', 0, -160), cf1 = await p.evaluate(() => document.querySelector('#cf3d-stage canvas').toDataURL());
    ok(cf0 && Math.abs(cfs.after - cfs.before) < 2 && cf1 !== cf0 && await p.evaluate(() => getComputedStyle(document.querySelector('#cf3d-stage canvas')).touchAction) === 'none', T + 'an up and down drag on the cash flow tree map tilts it, the page stays put (scroll ' + cfs.before + ' -> ' + cfs.after + ')');
    await p.evaluate(() => showTab('house')); await p.waitForFunction(() => window.HB3D && HB3D.viewer && HB3D.viewer.model, null, { timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(800);
    const hp0 = await p.evaluate(() => HB3D.viewer && HB3D.viewer.pitch);
    await swipe(p, '#house-scene canvas', 0, 140);
    const hp1 = await p.evaluate(() => HB3D.viewer && HB3D.viewer.pitch);
    ok(hp1 > (typeof hp0 === 'number' ? hp0 : 20 * Math.PI / 180) + 0.2 && hp1 <= 1.2 + 1e-6, T + 'one finger tilts the house builder camera, and never under the ground (pitch ' + hp0 + ' -> ' + hp1 + ')');
    // 2. the side guide
    const g = await p.evaluate(() => { const t = document.querySelector('#vp-guide-house .vp-guide-tab'), cs = getComputedStyle(t), kids = [...t.querySelectorAll('svg')].map(s => s.getAttribute('class'));
      return { r: [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius], kids, lines: t.querySelectorAll('line').length, role: t.getAttribute('role') }; });
    ok(g.r[0] === '0px' && g.r[3] === '0px' && parseFloat(g.r[1]) >= 6 && parseFloat(g.r[2]) >= 6, T + 'the guide tab is flat on the screen edge and rounded toward the viewport (' + g.r.join(' ') + ')');
    ok(g.kids[0] === 'vp-gt-info' && g.kids[1] === 'vp-gt-arrow' && g.lines === 0 && g.role === 'button', T + 'the guide tab shows a small info mark at the top and an arrow, no three lines (' + g.kids.join(',') + ')');
    // 3. the house type strip
    const s = await p.evaluate(() => { const c = document.getElementById('hbt-chip'), sc = document.getElementById('house-scene').getBoundingClientRect(), cr = c.getBoundingClientRect(),
      sm = c.querySelector('.hbt-chip-txt small').getBoundingClientRect(), nm = c.querySelector('#hbt-chip-nm'), nr = nm.getBoundingClientRect(), tok = c.querySelector('.hbt-chip-tok').getBoundingClientRect();
      return { top: cr.top - sc.top, right: sc.right - cr.right, oneLine: Math.abs((sm.top + sm.bottom) / 2 - (nr.top + nr.bottom) / 2) < 6, order: sm.right <= nr.left && nr.right <= tok.left,
        w: getComputedStyle(nm).fontWeight, col: getComputedStyle(nm).color, gold: getComputedStyle(c).getPropertyValue('--gold').trim(), tok: tok.width, slate: !!c.querySelector('.hbt-chip-sl'), h: cr.height }; });
    ok(s.top <= 16 && s.right <= 16 && s.oneLine && s.order, T + 'the house type runs along the top: "House type", then the type, then the icon at the top right (' + JSON.stringify(s) + ')');
    ok(s.w === '300', T + 'the type name is thin (weight ' + s.w + ')');
    ok(s.tok >= 30 && s.tok <= 40 && !s.slate && s.h >= 44, T + 'the icon is the circle alone, smaller (' + s.tok + ' px), the strip keeps a 44 px tap height');
    await p.context().close();
    // 4. the icons (the sprite) and 5. the dialog, on a phone with the browser bars showing
    const q = await open(theme, 390, 640);
    await q.evaluate(() => showTab('house')); await q.waitForTimeout(1200);
    const ic = await q.evaluate(() => { const sw = id => { const s = document.getElementById(id), g = s && s.querySelector('g[stroke="currentColor"], g[fill="none"]'); return g ? g.getAttribute('style') : ''; };
      const ter = document.getElementById('vi-ht-terraced'), semi = document.getElementById('vi-ht-semi'), apt = document.getElementById('vi-ht-apartment');
      const box = id => { const s = document.getElementById(id), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 48 48'); svg.style.cssText = 'position:fixed;left:0;top:0;width:48px;height:48px'; const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = s.innerHTML; svg.appendChild(g); document.body.appendChild(svg); const r = g.getBBox(); svg.remove(); return [r.x, r.y, r.x + r.width, r.y + r.height]; };
      const ids = ['terraced', 'semi', 'detached', 'mansion', 'flat', 'apartment'].map(t => 'vi-ht-' + t);
      return { sw: ids.map(sw), half: [ter.querySelectorAll(':scope > g[opacity=".5"]').length, semi.querySelectorAll(':scope > g[opacity=".5"]').length],
        aptLeft: /M15 41V8/.test(apt.innerHTML), boxes: ids.map(box) }; });
    ok(ic.sw.every(x => /\* \.9\)/.test(x)), T + 'every house type icon draws thinner lines (' + ic.sw[0] + ')');
    ok(ic.half[0] === 2 && ic.half[1] === 1, T + 'terraced: the two side houses at 50%; semi-detached: the left half at 50% (' + ic.half.join(',') + ')');
    ok(ic.aptLeft, T + 'the apartment draws its left edge');
    // inside the medal's inner ring: within 24 units of the icon's centre (24, 24) in the 48 box (the ring is about 28)
    const far = ic.boxes.map(bb => Math.max(...[[bb[0], bb[1]], [bb[2], bb[1]], [bb[0], bb[3]], [bb[2], bb[3]]].map(([x, y]) => Math.hypot(x - 24, y - 24))));
    ok(far.every(d => d <= 25.5), T + 'no house type icon reaches the circle\'s edge (furthest corner ' + Math.max(...far).toFixed(1) + ' of 28)');
    await q.evaluate(() => hbtOpen()); await q.waitForTimeout(600);
    const cdp = await q.context().newCDPSession(q), t = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 195, y, id: 1 }] });
    await t('touchStart', 560); for (let i = 1; i <= 12; i++) await t('touchMove', 560 - i * 45); await t('touchEnd'); await q.waitForTimeout(700);
    const d = await q.evaluate(() => { const last = [...document.querySelectorAll('#htypes .hbtn')].slice(-3).map(x => { const r = x.querySelector('.pr').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; });
      const hd = document.querySelector('#hbt-pan .hbt-hd-tok'), hs = getComputedStyle(hd);
      const ops = [...document.querySelectorAll('#htypes .hbtn')].map(x => ({ on: x.classList.contains('active'), o: getComputedStyle(x.querySelector('.ico')).opacity }));
      return { last, card: !!hd.querySelector('.wt-card'), medal: !!hd.querySelector('.hbt-medal'), ring: hs.boxShadow, teal: getComputedStyle(hd).getPropertyValue('--teal').trim(), ops }; });
    ok(d.last.every(Boolean), T + 'on a phone the dialog scrolls to the last three types, names and prices in view (' + d.last.join(',') + ')');
    ok(d.medal && !d.card && /0px 0px 0px 2px/.test(d.ring), T + 'the dialog\'s top left shows the chosen type\'s circle ringed teal, no grey card (' + d.ring + ')');
    ok(d.ops.filter(o => o.on).every(o => o.o === '1') && d.ops.filter(o => !o.on).every(o => o.o === '0.75'), T + 'the chosen type at 100%, the others at 75% (' + d.ops.map(o => o.o).join(',') + ')');
    await q.evaluate(() => document.querySelector('#htypes .hbtn[data-type="semi"]').click()); await q.waitForTimeout(500);
    const d2 = await q.evaluate(() => [...document.querySelectorAll('#htypes .hbtn')].map(x => x.dataset.type + ':' + getComputedStyle(x.querySelector('.ico')).opacity));
    ok(d2.includes('semi:1') && d2.includes('terraced:0.75'), T + 'picking another type swaps which one is full (' + d2.join(',') + ')');
    await q.context().close();
  }
  ok(!errs.length, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack || e); process.exit(1); });
