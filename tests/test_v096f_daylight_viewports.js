// v0.96 batch F: the Daylight look of the 3D viewports (owner, 1 Dec 2026, docs/QUEUE.md batch F: "It's too white. So make the grid darker on all
// the viewports on the daylight mode. So a darker teal, so the ground plane's more apparent. And then make the daylight mode more orange, more darker
// yellow. And then when it says total cache, change that to a teal box ... Try and make the horizons quite clear ... just make the bounding rectangle
// a darker stroke of gold. Keep the plane the same color."). Night is "perfect" and must not change.
// Checks, Daylight against Night (Night value for value as before):
//  1. grid: a darker teal (#0B5F5B) and stronger on every viewport: cash and metals, the item viewer (Wealth inventory, Liabilities), Net worth in 3D, House Builder
//  2. sky: the warmer, deeper golden hour (#F7E4B8 at the top, a deeper orange sun) on every 3D stage
//  3. horizon: the ground ends in a cool teal haze (#C5D5CD) against the warm sky (cash fog and ground disc; item viewer fog; Net worth and House Builder draw it)
//  4. the total readout is a teal box (#185550, light ink) in Daylight: cash "TOTAL CASH", the Net worth tags; gold at Night. The House Builder row tag stays gold for now
//  5. only the outer bounding rectangle takes a darker gold (#8A6414); the pad fill and the contact shadow keep their colour and strength
// Run: node tests/test_v096f_daylight_viewports.js   (VI_INDEX=/path/to/index.html tests another copy)
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const parse = c => { const m = String(c).match(/[\d.]+/g); return m ? { r: +m[0], g: +m[1], b: +m[2], a: m[3] == null ? 1 : +m[3] } : null; };
const lum = c => [c.r, c.g, c.b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const same = (a, b, t) => a && b && Math.abs(a.r - b.r) <= t && Math.abs(a.g - b.g) <= t && Math.abs(a.b - b.b) <= t;
const WARM = 'rgb(247, 228, 184)';   // #F7E4B8, the new top of the Daylight sky
const OLD_TOP = 'rgb(255, 246, 221)';   // #FFF6DD, the old one
const seed = theme => {
  localStorage.setItem('vi-theme', theme); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('vi_pioneer', JSON.stringify({ active: true, email: 't@t.com' }));
  if (localStorage.getItem('pos_al1')) return;
  localStorage.setItem('pos_al1', JSON.stringify({ metals: { gold: 0, silver: 0, platinum: 0, palladium: 0 },
    cashAccounts: [{ id: 1, name: 'Monzo', type: 'Current', balance: 1000, rate: 0 }, { id: 2, name: 'Physical cash', type: 'Cash', balance: 100, rate: 0 }],
    otherAssets: [], liabilities: [{ id: 21, name: 'Honda Civic Type R', value: 4000, rate: 0, depRate: 10, runningCost: 80, addedDate: '2026-06-01T00:00:00Z' }] }));
};

(async () => {
  const b = await chromium.launch(); const errs = [];
  const run = async theme => {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce', colorScheme: theme === 'light' ? 'light' : 'dark' });
    await routeThree(ctx); const p = await ctx.newPage(); p.setDefaultTimeout(120000);
    p.on('pageerror', e => errs.push(theme + ': ' + e.message));
    await p.addInitScript(`(${seed.toString()})(${JSON.stringify(theme)})`);
    await p.goto(INDEX); await p.waitForTimeout(1500); await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    const R = {};
    // the cash coins stage
    await p.evaluate(() => { showTab('assets'); showSubtab('assets', 'cash', document.querySelector('.subtab-btn[onclick*="cash"]')); const e = document.getElementById('cashSceneCard'); if (e) e.scrollIntoView({ block: 'center' }); });
    await p.waitForFunction(() => window.V3 && V3.cash && V3.cash.grid && V3.cash.deco && document.querySelector('#cashSceneCard .v3-total'), null, { timeout: 90000 }).catch(() => {});
    R.cash = await p.evaluate(() => { const V = V3.cash; if (!V || !V.deco) return null; const sc = document.querySelector('#cashSceneCard .scene'), t = sc.querySelector('.v3-total'), ts = t && getComputedStyle(t);
      const m = V.deco.children.filter(o => o.isMesh && o.material && o.material.color && !o.material.map), fill = m[0], edge = V.deco.children.find(o => o.isLine);
      return { img: getComputedStyle(sc).backgroundImage, grid: V.grid.material.color ? new THREE.Color().fromArray(V.grid.geometry.attributes.color.array, 0).getHexString() : '', gridA: V.grid.material.opacity,
        fog: V.sc.fog.color.getHexString(), edge: edge && edge.material.color.getHexString(), fill: fill && fill.material.color.getHexString(), fillA: fill && fill.material.opacity,
        catcher: V.catcher && V.catcher.material.opacity, disc: !!V.sc.getObjectByName('v3-horizon'), tot: ts && { bg: ts.backgroundColor, c: ts.color } }; });
    // the item viewer's Daylight ground and the tile stage
    R.i3d = await p.evaluate(() => { const d = document.createElement('div'); d.className = 'inv-stage i3d-stage'; document.body.appendChild(d); const img = getComputedStyle(d).getPropertyValue('--stage-bg'); d.remove();
      return { day: I3D_ENV.day, img }; });
    // Net worth in 3D: its palettes, its tag's colour and the horizon it draws
    await p.evaluate(() => { showTab('overview'); const e = document.getElementById('nw3d-hero-stage'); if (e) e.scrollIntoView({ block: 'center' }); });
    await p.waitForTimeout(2500);
    R.nw = await p.evaluate(() => { const st = document.getElementById('nw3d-hero-stage'), cv = document.getElementById('nw3d-hero-cv'), P = window.ViNW3D && ViNW3D.pal ? ViNW3D.pal() : null;
      let tag = null; try { const k = cv.width / cv.clientWidth, px = cv.getContext('2d').getImageData(Math.round((cv.clientWidth - 22) * k), Math.round(24 * k), 1, 1).data;   // the tag sits top right (engine.js tag(): 14 px in, 14 px down)
        tag = { r: px[0], g: px[1], b: px[2] }; } catch (e) {}
      return { img: st && getComputedStyle(st).backgroundImage, P, tag, hz: window.ViNW3D && ViNW3D.horizon ? ViNW3D.horizon() : undefined }; });
    // House Builder: the Daylight ground numbers, the stage sky and the row label
    await p.evaluate(() => showTab('house')); await p.waitForTimeout(1500);
    R.hb = await p.evaluate(() => { const s = document.getElementById('house-scene'), rl = document.getElementById('hb3d-rowlabel');
      if (rl) rl.classList.add('brand'); const rs = rl && getComputedStyle(rl);
      return { img: s && getComputedStyle(s).backgroundImage, env: window.HB3D && HB3D.DAYLIGHT && HB3D.DAYLIGHT.env, rl: rs && { bg: rs.backgroundColor, c: rs.color }, hz: window.HB3D && HB3D.horizonY ? HB3D.horizonY() : undefined }; });
    // the still picture (no 3D on the device): its grid strokes and where its tag sits (coordinator, Pedro's final review, 1 Dec: MUST 3 and SMALL 6)
    R.still = await p.evaluate(() => { const cv = document.getElementById('hbStill'); if (!cv || typeof hbStill !== 'function') return null;
      const P = CanvasRenderingContext2D.prototype, sk = P.stroke, ft = P.fillText, strokes = new Set(), tags = [];
      P.stroke = function () { if (this.canvas === cv) strokes.add(String(this.strokeStyle)); return sk.apply(this, arguments); };
      P.fillText = function (t, x, y) { if (this.canvas === cv && /OF DEPOSIT|YOUR PLOT|MORTGAGE/.test(t)) tags.push({ t, y }); return ft.apply(this, arguments); };
      try { cv._key = null; hbStill(); } finally { P.stroke = sk; P.fillText = ft; }
      return { strokes: Array.from(strokes), tags }; });
    await ctx.close(); return R;
  };
  const D = await run('light'), N = await run('dark');
  const C = D.cash || {}, n = N.cash || {};
  // 1. grid
  ok(C.grid === '0b5f5b' && C.gridA >= 0.4, 'Daylight cash grid is the darker teal #0B5F5B at >= .4 (' + C.grid + ' at ' + C.gridA + ')');
  ok(D.i3d.day && D.i3d.day.grid.join() === '11,95,91' && D.i3d.day.gridA >= 0.5, 'Daylight item viewer grid is #0B5F5B at >= .5 (' + JSON.stringify(D.i3d.day && [D.i3d.day.grid, D.i3d.day.gridA]) + ')');
  ok(D.nw.P && D.nw.P.D.grid.join() === '11,95,91' && D.nw.P.D.gridA >= 0.4, 'Daylight Net worth grid is #0B5F5B at >= .4 (' + JSON.stringify(D.nw.P && [D.nw.P.D.grid, D.nw.P.D.gridA]) + ')');
  ok(D.hb.env && D.hb.env.grid.slice(0, 3).join() === '11,95,91' && D.hb.env.grid[3] >= 0.3, 'Daylight House Builder grid is #0B5F5B at >= .3 (' + JSON.stringify(D.hb.env && D.hb.env.grid) + ')');
  // 2. sky
  ok(C.img && C.img.includes(WARM) && !C.img.includes(OLD_TOP), 'Daylight cash stage sky is the warmer golden hour');
  ok(D.i3d.img.includes('#F7E4B8'), 'Daylight item tile stage sky is the warmer golden hour');
  ok(D.nw.img && D.nw.img.includes(WARM), 'Daylight Net worth stage sky is the warmer golden hour');
  ok(D.hb.img && D.hb.img.includes(WARM), 'Daylight House Builder stage sky is the warmer golden hour');
  // 3. horizon
  ok(C.fog === 'c5d5cd' && C.disc, 'Daylight cash: fog into a teal haze and a ground disc, so the horizon is clear (' + C.fog + ', disc ' + C.disc + ')');
  ok(D.i3d.day && D.i3d.day.hz.join() === '197,213,205' && D.i3d.day.hi.join() === '243,214,156', 'Daylight item viewer: teal haze ground against a warm sky band (' + JSON.stringify(D.i3d.day && [D.i3d.day.hz, D.i3d.day.hi]) + ')');
  ok(typeof D.nw.hz === 'number', 'Daylight Net worth draws a horizon (y ' + D.nw.hz + ')');
  ok(typeof D.hb.hz === 'number', 'Daylight House Builder draws a horizon (y ' + D.hb.hz + ')');
  // 4. the readout
  const teal = { r: 24, g: 85, b: 80 };
  ok(C.tot && same(parse(C.tot.bg), teal, 1) && cr(parse(C.tot.c), parse(C.tot.bg)) >= 4.5, 'Daylight "TOTAL CASH" is a teal box with light ink (' + JSON.stringify(C.tot) + ')');
  ok(D.nw.tag && same(D.nw.tag, teal, 6), 'Daylight Net worth tag is a teal box (' + JSON.stringify(D.nw.tag) + ')');
  ok(D.hb.rl && same(parse(D.hb.rl.bg), { r: 232, g: 197, b: 106 }, 1), 'Daylight House Builder row tag stays gold until the owner says (coordinator plan, 1 Dec) (' + JSON.stringify(D.hb.rl) + ')');
  // labels on the sky stay readable: the house type name (#60480B) and the muted ink (#3A5052) at 4.5:1 on every sky stop and at the sun's centre
  const sun = (a => ({ r: 247 + (214 - 247) * a, g: 228 + (128 - 228) * a, b: 184 + (36 - 184) * a }))(0.3), stops = ['#F7E4B8', '#F9ECCD', '#F9F1DF', '#E7EFEA', '#DCEAE6'].map(h => parse('rgb(' + [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(',') + ')')).concat([sun]);
  const worst = Math.min(...stops.map(s => Math.min(cr({ r: 96, g: 72, b: 11 }, s), cr({ r: 58, g: 80, b: 82 }, s))));
  ok(worst >= 4.5 && D.hb.img && D.hb.img.includes('rgba(214, 128, 36, 0.3)'), 'Daylight sky keeps labels at 4.5:1 or better (worst ' + worst.toFixed(2) + ':1, sun at .3)');
  // 5. the rectangles
  ok(C.edge === '8a6414', 'Daylight cash bounding rectangle is the darker gold #8A6414 (' + C.edge + ')');
  ok(D.nw.P && D.nw.P.D.planeS.join() === '138,100,20' && D.nw.P.D.planeF.join() === '232,197,106' && D.nw.P.D.planeFA === 0.2, 'Daylight Net worth: darker gold stroke, the plane fill unchanged');
  ok(C.fill === 'fff6dd' && C.fillA === 0.7 && n.catcher != null && C.catcher === n.catcher, 'Daylight cash: the pad fill and the contact shadow keep their colour and strength (' + C.fill + ' ' + C.fillA + ', shadow ' + C.catcher + ')');
  // Night, value for value
  ok(n.grid === '44c0b9' && n.gridA === 0.3 && n.fog === '080808' && n.edge === 'e8c56a' && n.fill === '0b2a2c' && n.fillA === 0.55 && !n.disc, 'Night cash stage is today\'s (' + JSON.stringify(n) + ')');
  ok(n.tot && same(parse(n.tot.bg), { r: 232, g: 197, b: 106 }, 1), 'Night "TOTAL CASH" stays gold (' + JSON.stringify(n.tot) + ')');
  ok(N.nw.P && N.nw.P.N.grid.join() === '68,192,185' && N.nw.P.N.gridA === 0.28 && N.nw.P.N.planeS.join() === '232,197,106' && N.nw.hz === null, 'Night Net worth palette unchanged, no horizon drawn (hz ' + N.nw.hz + ')');
  ok(N.nw.tag && same(N.nw.tag, { r: 232, g: 197, b: 106 }, 6), 'Night Net worth tag stays gold (' + JSON.stringify(N.nw.tag) + ')');
  ok(N.hb.rl && same(parse(N.hb.rl.bg), { r: 232, g: 197, b: 106 }, 1), 'Night House Builder row label stays gold (' + JSON.stringify(N.hb.rl) + ')');
  ok(N.hb.hz === null, 'Night House Builder draws no horizon (' + N.hb.hz + ')');
  ok(!N.nw.img || !N.nw.img.includes(WARM), 'Night Net worth stage keeps its own background');
  // the House Builder still picture: the Daylight grid is the darker teal too, Night's stays; its tag sits below the HOME TYPE chip
  ok(D.still && D.still.strokes.some(c => /^rgba\(11, 95, 91, 0\.3\d*\)$/.test(c)) && !D.still.strokes.some(c => /^rgba\(0, 127, 123/.test(c)), 'Daylight still picture: grid #0B5F5B, as the 3D (' + JSON.stringify(D.still && D.still.strokes.slice(0, 6)) + ')');
  ok(N.still && N.still.strokes.some(c => /^rgba\(68, 192, 185, 0\.3\)$/.test(c)) && !N.still.strokes.some(c => /^rgba\(11, 95, 91/.test(c)), 'Night still picture grid unchanged (' + JSON.stringify(N.still && N.still.strokes.slice(0, 6)) + ')');
  ok([D.still, N.still].every(x => x && x.tags.length && x.tags.every(t => t.y >= 54 + 16)), 'the still picture\'s tag sits below the HOME TYPE chip, from 54 px down (' + JSON.stringify([D.still && D.still.tags, N.still && N.still.tags]) + ')');
  ok(!errs.length, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL:', e.message); process.exit(1); });
