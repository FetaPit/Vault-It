// v0.96 Daylight 3D, "Golden hour lite" (owner, 29 Nov 2026: "the daylight mode coupled with exising 3d viewport environment is jarring ...
// make a comlimentary daylight 3d viewport environment"; of three prototypes the owner picked C, Golden hour lite).
// Daylight: the house builder stage is a cream sky with a low gold sun easing into a soft teal ground (CSS), the engine draws a cream
// ground pad, warmer teal bricks and a far-side haze (house_gl.js DAYLIGHT), and the words over the scene are dark ink that reads at 4.5:1
// on what is really behind them (pixels read back with the word hidden). Night is today's, value for value. The still picture (no 3D)
// and the Net worth in 3D scenes follow Daylight too; their figures do not change. Brick value stays deposit target x 0.77 / bricks.
// Run: node tests/test_v096_daylight_3d.js   (VI_INDEX=/path/to/index.html tests another copy)
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const hseed = (o, theme) => `(function(){localStorage.setItem('vi-theme',${JSON.stringify(theme)});if(localStorage.getItem('ht3'))return;localStorage.setItem('vi_declined_demo','true');localStorage.setItem('vi_session',JSON.stringify({email:'t@t.com',expiry:Date.now()+1e10}));localStorage.setItem('vi_user',JSON.stringify({name:'T',email:'t@t.com',pro:true}));localStorage.setItem('vi_pioneer','true');localStorage.setItem('ht3',${JSON.stringify(JSON.stringify(o))});})()`;
const nseed = (theme) => {
  localStorage.setItem('vi-theme', theme); localStorage.setItem('vi-flag-nw', '1');
  if (localStorage.getItem('pos_debt1')) return;
  localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ id: 1, name: 'Salary', amount: 2400, cat: 'salary' }], expenses: [{ id: 3, name: 'Rent', amount: 700, type: 'ce' }],
    snapshots: [{ month: '2026-03', nw: 4200, debt: 9800, income: 2300 }, { month: '2026-06', nw: 6900, debt: 9000, income: 2300 }, { month: '2026-08', nw: 9100, debt: 8100, income: 2400 }] }));
  localStorage.setItem('pos_debt1', JSON.stringify({ debts: [{ id: 1, name: 'Barclaycard', original: 2500, balance: 2000, rate: 20, min: 60, type: 'credit' }] }));
  localStorage.setItem('pos_al1', JSON.stringify({ metals: { gold: 0, silver: 0, platinum: 0, palladium: 0 }, cashAccounts: [{ id: 1, name: 'Savings', type: 'Savings', balance: 6420, rate: 4 }], otherAssets: [], liabilities: [] }));
  localStorage.setItem('ht3', JSON.stringify({ saved: 8500, target: 240000, houseType: 'terraced', depositPct: 20, deposits: [] }));
};
// colour maths (WCAG 2.x)
const parse = c => { const m = String(c).match(/[\d.]+/g); return m ? { r: +m[0], g: +m[1], b: +m[2], a: m[3] == null ? 1 : +m[3] } : null; };
const hex = h => ({ r: parseInt(h.substr(1, 2), 16), g: parseInt(h.substr(3, 2), 16), b: parseInt(h.substr(5, 2), 16), a: 1 });
const lum = c => [c.r, c.g, c.b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const over = (f, bg) => ({ r: f.r * f.a + bg.r * (1 - f.a), g: f.g * f.a + bg.g * (1 - f.a), b: f.b * f.a + bg.b * (1 - f.a), a: 1 });
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const same = (a, b, t) => a && b && Math.abs(a.r - b.r) <= t && Math.abs(a.g - b.g) <= t && Math.abs(a.b - b.b) <= t;
const near = (a, b) => a && b && a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-3);
// option C, as the owner saw it on sheet_c (src/hb3d/house_gl.js DAYLIGHT and src/app/shell/daylight.css)
const SKY = ['#FFF6DD', '#F6EFDD', '#E7EFEA', '#DCEAE6'];
const C_PAL = { brick: [0.344, 0.755, 0.688], tile: [0.2, 0.55, 0.6], edge: [0.13, 0.2, 0.16], fog: [0.93, 0.92, 0.85, 0.38] };

(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctxOf = async (w, theme, init) => {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', colorScheme: theme === 'light' ? 'light' : 'dark' });
    await routeThree(ctx); const p = await ctx.newPage(); p.setDefaultTimeout(120000);
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.addInitScript(init); return p;
  };
  const house = async (w, theme, o) => {
    const p = await ctxOf(w, theme, hseed(o, theme));
    await p.goto(INDEX); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => { showTab('house'); document.getElementById('house-scene').scrollIntoView({ block: 'center' }); });
    await p.waitForFunction(() => window.HB3D && HB3D.viewer && HB3D.viewer.model && HB3D.viewer._bDraws > 0, null, { timeout: 90000 }).catch(() => {});
    await p.waitForFunction(() => HB3D.viewer.settled(), null, { timeout: 120000, polling: 500 }).catch(() => {});
    await p.waitForTimeout(600); return p;
  };
  // the pixels really behind an element: hide it (and its backing), shoot its box, read the shot back in the page
  const behind = async (p, sel) => {
    const box = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null; e.setAttribute('data-vis', e.style.visibility); e.style.visibility = 'hidden'; return { x: r.left, y: r.top, width: r.width, height: r.height }; }, sel);
    if (!box) return null;
    await p.waitForTimeout(80);
    const png = await p.screenshot({ clip: box });
    await p.evaluate(s => { const e = document.querySelector(s); e.style.visibility = e.getAttribute('data-vis') || ''; e.removeAttribute('data-vis'); }, sel);
    return p.evaluate(async b64 => {
      const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()), c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let lo = null, hi = null, lL = 9, hL = -1;
      const L = (r, gg, bb) => [r, gg, bb].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
      for (let i = 0; i < d.length; i += 4) { const l = L(d[i], d[i + 1], d[i + 2]); if (l < lL) { lL = l; lo = { r: d[i], g: d[i + 1], b: d[i + 2], a: 1 }; } if (l > hL) { hL = l; hi = { r: d[i], g: d[i + 1], b: d[i + 2], a: 1 }; } }
      return { lo, hi };
    }, png.toString('base64'));
  };
  // worst contrast of a text colour over what is behind it, through an optional backing (a frosted strip or a pill)
  const worst = (fg, bk, backing) => Math.min(...[bk.lo, bk.hi].map(px => { const bg = backing ? over(backing, px) : px; return cr(over(fg, bg), bg); }));
  const looks = p => p.evaluate(() => {
    const v = HB3D.viewer, sc = document.getElementById('house-scene'), cs = getComputedStyle(sc), q = s => document.querySelector(s), col = s => { const e = q(s); return e ? getComputedStyle(e).color : null; };
    const names = ['uBrick', 'uTile', 'uEdge', 'uFog'].filter(n => v.R && v.R.U[n]);
    const before = q('#house-scene.hb-brand .hud-btn') ? getComputedStyle(q('#house-scene.hb-brand .hud-btn'), '::before') : null;
    const HG = v._hg, pad = HG ? v._pt(HG.cx - HG.big * 0.55, 0, HG.cz + HG.big * 0.55) : null, dpr = v.dpr, px = pad ? Array.from(v.g2u.getImageData(Math.round(pad[0] * dpr), Math.round(pad[1] * dpr), 1, 1).data) : null;
    return { day: HB3D.daylight ? HB3D.daylight() : null, img: cs.backgroundImage, bgc: cs.backgroundColor, u: v.readUniforms(names), pad: px,
      cap: col('#hb3d-cap'), capBg: q('#hb3d-cap') ? getComputedStyle(q('#hb3d-cap')).backgroundColor : null, chip: col('#house-scene .hbt-chip-txt b'), chipS: col('#house-scene .hbt-chip-txt small'),
      btn: col('#house-scene.hb-brand .hud-btn'), btnBg: before && before.backgroundColor, pill: col('#hb3d-bpill'), pillBg: q('#hb3d-bpill') ? getComputedStyle(q('#hb3d-bpill')).backgroundColor : null,
      row: col('#hb3d-rowlabel'), rowBg: q('#hb3d-rowlabel') ? getComputedStyle(q('#hb3d-rowlabel')).backgroundColor : null,
      ring: q('#hb3d-lead .ring') ? getComputedStyle(q('#hb3d-lead .ring')).stroke : null,
      per: hbBrickInfo().perBrick, want: depositTarget() * 0.77 / hbBrickInfo().total, draws: v._bDraws };
  });
  const semi = { saved: 20000, target: 320000, houseType: 'semi', depositPct: 20, deposits: [{ amount: 20000, date: '01/10/2026' }], prices: { semi: 320000 } };

  // ── 1. Daylight, Level 1, 1100 px: the golden hour stage, the engine in it, and dark ink that reads on what is behind it ──
  let p = await house(1100, 'light', semi), d = await looks(p);
  ok(d.day === 'golden', 'Daylight: the 3D engine draws the golden hour environment (' + d.day + ')');
  ok(SKY.every(h => { const c = hex(h); return d.img.includes('rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')'); }) && /rgba\(232, 197, 106, 0\.42\)/.test(d.img), 'Daylight: the stage sky is cream into soft teal with the gold sun (' + d.img.slice(0, 90) + '...)');
  ok(near(d.u.uBrick, C_PAL.brick) && near(d.u.uTile, C_PAL.tile) && near(d.u.uEdge, C_PAL.edge), 'Daylight: warmer teal brick, tile and edge uniforms (brick ' + JSON.stringify(d.u.uBrick) + ')');
  ok(near(d.u.uFog, C_PAL.fog), 'Daylight: the far-side haze is on (' + JSON.stringify(d.u.uFog) + ')');
  ok(d.pad && d.pad[3] > 100 && d.pad[0] >= d.pad[1] && d.pad[1] >= d.pad[2] && d.pad[0] > 200, 'Daylight: the ground pad under the house is warm cream (' + JSON.stringify(d.pad) + ')');
  const capC = parse(d.cap), capB = parse(d.capBg);
  ok(same(capC, hex('#1E4A48'), 1) && capB && capB.a > 0.8 && same(capB, hex('#F8FBFA'), 1), 'Daylight: the caption is #1E4A48 on a frosted paper strip (' + d.cap + ' on ' + d.capBg + ')');
  ok(same(parse(d.chip), hex('#0B1F22'), 1) && same(parse(d.chipS), hex('#0B1F22'), 1), 'Daylight: the house type chip is dark ink #0B1F22 (' + d.chip + ')');
  ok(same(parse(d.btn), hex('#185550'), 1) && same(parse(d.btnBg), hex('#FFFFFF'), 1), 'Daylight: the camera pill is white with #185550 icons (' + d.btn + ' on ' + d.btnBg + ')');
  ok(same(parse(d.pill), hex('#60480B'), 1), 'Daylight: the BRICK # pill text is #60480B (' + d.pill + ' on ' + d.pillBg + ')');
  ok(/184, 134, 46/.test(d.ring || ''), 'Daylight: guide lines and ring are #B8862E (' + d.ring + ')');
  ok(Math.abs(d.per - d.want) < 1e-9, 'brick value = deposit target x 0.77 / bricks (£' + d.per.toFixed(2) + ')');
  // contrast against the real pixels behind each word (the word and its backing hidden, the stage shot, the backing put back in maths)
  const bkCap = await behind(p, '#hb3d-cap'), bkChip = await behind(p, '#house-scene .hbt-chip-txt b');
  if (bkCap) { const w = worst(capC, bkCap, capB); ok(w >= 4.5, 'Daylight: caption on its strip over the scene >= 4.5:1 (worst ' + w.toFixed(2) + ')'); } else ok(false, 'caption is on the stage');
  if (bkChip) { const w = worst(parse(d.chip), bkChip, null); ok(w >= 4.5, 'Daylight: house type over the sky >= 4.5:1 (worst ' + w.toFixed(2) + ')'); } else ok(false, 'house type chip is on the stage');
  const wBtn = cr(parse(d.btn), parse(d.btnBg)); ok(wBtn >= 4.5, 'Daylight: camera icons on the white pill >= 4.5:1 (' + wBtn.toFixed(2) + ')');
  const pillB = parse(d.pillBg); const wPill = Math.min(...SKY.map(h => { const bg = over(pillB, hex(h)); return cr(over(parse(d.pill), bg), bg); }));
  ok(wPill >= 4.5, 'Daylight: BRICK # on its white pill over the sky >= 4.5:1 (worst ' + wPill.toFixed(2) + ')');
  const wRow = cr(parse(d.row), parse(d.rowBg)); ok(wRow >= 4.5, 'the gold ROW tag reads (' + d.row + ' on ' + d.rowBg + ', ' + wRow.toFixed(2) + ':1)');
  const rowDay = { c: d.row, b: d.rowBg };
  // Night <-> Daylight at run time: the sleeping stage (reduced motion) draws one new frame in the other light
  const sw = await p.evaluate(async () => { const v = HB3D.viewer, n0 = v._bDraws; viToggleTheme(); await new Promise(r => setTimeout(r, 700)); const a = { n: v._bDraws - n0, u: v.readUniforms(['uBrick'])[ 'uBrick' ], t: viTheme() }; viToggleTheme(); await new Promise(r => setTimeout(r, 700)); a.back = v.readUniforms(['uBrick']).uBrick; return a; });
  ok(sw.t === 'dark' && sw.n >= 1 && near(sw.u, [0.267, 0.753, 0.725]) && near(sw.back, C_PAL.brick), 'switching Night and back redraws the sleeping stage in each light (' + sw.n + ' frame(s), Night brick ' + JSON.stringify(sw.u) + ')');
  // the still picture (no 3D on the device) follows Daylight: golden sky at the top, soft teal at the bottom
  const still = await p.evaluate(() => { const cv = document.getElementById('hbStill'); cv._key = null; hbStill(); const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    return { top: Array.from(g.getImageData(Math.round(W * .7), 2, 1, 1).data), bot: Array.from(g.getImageData(2, H - 3, 1, 1).data) }; });
  ok(same({ r: still.top[0], g: still.top[1], b: still.top[2] }, hex('#FFF6DD'), 6) && still.bot[1] > still.bot[0], 'Daylight: the still picture has the golden hour sky (top ' + still.top.slice(0, 3) + ', bottom ' + still.bot.slice(0, 3) + ')');
  await p.context().close();

  // ── 2. Daylight, Level 2 (paying the mortgage), 390 px: same environment, same ink, no sideways scroll ──
  const l2 = { saved: 37500, target: 250000, houseType: 'terraced', houseMode: 'purchased', depositPct: 15, mortgageBalance: 191250, valuation: 250000, purchase: { price: 250000, deposit: 37500, depositTarget: 37500, date: '2026-10-01' }, deposits: [{ amount: 37500, date: '01/10/2026' }], prices: { terraced: 250000 }, calc: { over: 300, _set: true, price: 250000, dep: 37500, bal: 212500, val: 250000 } };   // as tests/test_hb3d_levels.js
  p = await house(390, 'light', l2); d = await looks(p);
  const sx = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const l2mode = await p.evaluate(() => hbSceneMode().mode);
  ok(l2mode === 'equity' && d.day === 'golden' && near(d.u.uBrick, C_PAL.brick) && same(parse(d.cap), hex('#1E4A48'), 1), 'Daylight 390 px, Level 2 (' + l2mode + '): the golden hour stage and the dark ink caption (' + d.cap + ')');
  const bk2 = await behind(p, '#hb3d-cap'); if (bk2) { const w = worst(parse(d.cap), bk2, parse(d.capBg)); ok(w >= 4.5, 'Daylight 390 px: caption >= 4.5:1 over the scene (worst ' + w.toFixed(2) + ')'); }
  ok(sx <= 1, 'Daylight 390 px: no sideways scroll (' + sx + ')');
  await p.context().close();

  // ── 3. Night, 1100 px: exactly today's values ──
  p = await house(1100, 'dark', semi); const n = await looks(p);
  ok(n.day == null, 'Night: no Daylight environment');
  ok(n.img === 'none' || !/255, 246, 221/.test(n.img), 'Night: the stage has no golden hour sky (' + n.img.slice(0, 60) + ')');
  ok(near(n.u.uBrick, [0.267, 0.753, 0.725]) && (!n.u.uFog || n.u.uFog.every(x => x === 0)), 'Night: the brick uniform is today\'s and the haze is off (' + JSON.stringify(n.u.uBrick) + ', fog ' + JSON.stringify(n.u.uFog) + ')');
  ok(n.pad && n.pad[1] > n.pad[0], 'Night: the ground glow is today\'s teal (' + JSON.stringify(n.pad) + ')');
  ok(same(parse(n.cap), hex('#B6D8D6'), 1) && /rgba\(0, 0, 0, 0\)|transparent/.test(n.capBg), 'Night: the caption is today\'s #B6D8D6 with no strip (' + n.cap + ', ' + n.capBg + ')');
  ok(same(parse(n.btn), hex('#44C0B9'), 1), 'Night: the camera icons are today\'s teal (' + n.btn + ')');
  ok(rowDay.c === n.row && rowDay.b === n.rowBg, 'the gold ROW tag is the same in both lights (' + n.row + ' on ' + n.rowBg + ')');
  const stillN = await p.evaluate(() => { const cv = document.getElementById('hbStill'); cv._key = null; hbStill(); const g = cv.getContext('2d'); return Array.from(g.getImageData(2, 2, 1, 1).data); });
  ok(stillN[0] < 20 && stillN[1] < 30 && stillN[2] < 30, 'Night: the still picture keeps its dark stage (' + stillN.slice(0, 3) + ')');
  await p.context().close();

  // ── 4. Net worth in 3D: the same sky in Daylight, its own words in dark ink, the figures unchanged; Night as today ──
  const nw = async theme => {
    const q = await ctxOf(1100, theme, `(${nseed.toString()})(${JSON.stringify(theme)})`);
    await q.addInitScript(() => { window.__txt = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t) { const id = this.canvas && this.canvas.id; if (/nw3d-(hero|trk)-cv/.test(id || '') && window.__txt.length < 4000) window.__txt.push({ id, t: String(t), f: String(this.fillStyle) }); return f.apply(this, arguments); }; });
    await q.goto(INDEX); await q.waitForTimeout(1500);
    await q.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await q.evaluate(() => { showTab('overview'); try { nw3d.setMain('3d', true); } catch (e) {} });
    for (const id of ['nw3d-hero-stage', 'nw3d-trk-stage']) { await q.evaluate(i => { const e = document.getElementById(i); if (e) e.scrollIntoView({ block: 'center' }); }, id); await q.waitForTimeout(2500); }
    const r = await q.evaluate(() => { const s = id => { const e = document.getElementById(id); return e ? getComputedStyle(e) : null; }, h = s('nw3d-hero-stage'), t = s('nw3d-trk-stage'), btn = document.querySelector('#nw3d-hero-stage .nw3d-hud button');
      const pick = re => { const x = window.__txt.filter(o => re.test(o.t)); return x.length ? x[x.length - 1] : null; };
      return { hero: h && h.backgroundImage, trk: t && t.backgroundImage, teal: h && h.getPropertyValue('--teal').trim(), btn: btn && getComputedStyle(btn).color, btnBg: btn && getComputedStyle(btn).backgroundColor,
        today: pick(/^TODAY$/), month: window.__txt.filter(o => o.id === 'nw3d-trk-cv' && /^[A-Z][a-z]{2} '\d\d$/.test(o.t) && !/^#1a1400$/i.test(o.f)).slice(-1)[0] || null, /* the month names on the floor, not the gold read-out box */ texts: Array.from(new Set(window.__txt.filter(o => o.id === 'nw3d-trk-cv').map(o => o.t + '|' + o.f))).slice(0, 12), tag: pick(/^(NET WORTH|OUT OF THE RED|IN THE RED)$/), fig: pick(/£/), n: window.__txt.length };
    });
    await q.context().close(); return r;
  };
  const nd = await nw('light'), nn = await nw('dark');
  console.log('progress words: ' + JSON.stringify(nd.texts));
  ok(nd.hero && SKY.every(h => { const c = hex(h); return nd.hero.includes('rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')'); }) && nd.trk === nd.hero, 'Daylight: Net worth in 3D and its progress blocks stand in the golden hour sky (' + (nd.hero || '').slice(0, 70) + '...)');
  ok(nd.teal.toUpperCase() === '#185550' && same(parse(nd.btn), hex('#185550'), 1) && cr(parse(nd.btn), over(parse(nd.btnBg), hex('#FFF6DD'))) >= 4.5, 'Daylight: the net worth zoom buttons are #185550 on white (' + nd.btn + ' on ' + nd.btnBg + ')');
  ok(nd.month && /^#3a5052$/i.test(nd.month.f) && Math.min(...SKY.map(h => cr(hex('#3A5052'), hex(h)))) >= 4.5, 'Daylight: month names on the sky are #3A5052, >= 4.5:1 (' + (nd.month && nd.month.t + ' ' + nd.month.f) + ')');
  ok(nd.today && /^#60480b$/i.test(nd.today.f) && Math.min(...SKY.map(h => cr(hex('#60480B'), hex(h)))) >= 4.5, 'Daylight: TODAY on the sky is #60480B, >= 4.5:1 (' + (nd.today && nd.today.f) + ')');
  ok(nd.tag && nn.tag && nd.tag.f === nn.tag.f && nd.fig && nn.fig && nd.fig.t === nn.fig.t && nd.fig.f === nn.fig.f, 'the figures and the gold tag are the same in both lights (' + (nd.fig && nd.fig.t + ' ' + nd.fig.f) + ')');
  ok(!/255, 246, 221/.test(nn.hero || '') && nn.teal.toUpperCase() === '#44C0B9', 'Night: Net worth in 3D keeps today\'s stage (' + nn.teal + ')');
  ok(nn.month && /168,\s*176,\s*176/.test(nn.month.f) && nn.today && /^#e8c56a$/i.test(nn.today.f), 'Night: month names and TODAY are today\'s colours (' + (nn.month && nn.month.f) + ', ' + (nn.today && nn.today.f) + ')');

  ok(!errs.length, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack || e); process.exit(1); });
