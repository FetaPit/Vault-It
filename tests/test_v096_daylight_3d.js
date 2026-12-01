// v0.96 Daylight 3D, "Golden hour lite" (owner, 29 Nov 2026: "the daylight mode coupled with exising 3d viewport environment is jarring ...
// make a comlimentary daylight 3d viewport environment"; of three prototypes the owner picked C, Golden hour lite).
// Daylight: the house builder stage is a cream sky with a low gold sun easing into a soft teal ground (CSS), the engine draws a cream
// ground pad, warmer teal bricks and a far-side haze (house_gl.js DAYLIGHT), and the words over the scene are dark ink that reads at 4.5:1
// on what is really behind them (pixels read back with the word hidden). Night is today's, value for value. The still picture (no 3D)
// and the Net worth in 3D scenes follow Daylight too; their figures do not change. Brick value stays deposit target x 0.77 / bricks.
// v0.96 colour tune (owner, 29 Nov 2026: "make the house shading a bit lighter and change the colours of the networth 3d builder and networth
// over time catogories so they are more distinct and complimentary to the daylight mode. Keep the catagory colours within the same shade like
// red, for debt etc."): lighter Daylight house shading (3D and still); one Daylight category palette for Net worth in 3D, its progress blocks and
// the Net worth over time graph, every pair CIEDE2000 >= 12 apart and each >= 3:1 on the sky and on paper; names on paper plates at >= 4.5:1;
// the Liabilities and Wealth inventory viewers in the golden hour light. Night stays as it was.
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
  localStorage.setItem('pos_debt1', JSON.stringify({ debts: [{ id: 1, name: 'Barclaycard', original: 2500, balance: 2000, rate: 20, min: 60, type: 'credit' }, { id: 2, name: 'Car loan', original: 6000, balance: 3100, rate: 7, min: 150, type: 'loan' }] }));   // a plain loan: the debt red (the card keeps its brand colours)
  localStorage.setItem('pos_al1', JSON.stringify({ metals: { gold: 0, silver: 0, platinum: 0, palladium: 0 }, cashAccounts: [{ id: 1, name: 'Savings', type: 'Savings', balance: 6420, rate: 4 }], otherAssets: [], liabilities: [] }));
  localStorage.setItem('ht3', JSON.stringify({ saved: 8500, target: 240000, houseType: 'terraced', depositPct: 20, deposits: [] }));
};
// the item viewer (section 6): a car in Liabilities with a small model, as tests/test_v096_item3d_viewers.js
const iseed = theme => {
  localStorage.setItem('vi-theme', theme); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('vi_pioneer', JSON.stringify({ active: true, email: 't@t.com' }));
  if (!localStorage.getItem('pos_al1')) localStorage.setItem('pos_al1', JSON.stringify({ cashAccounts: [], otherAssets: [], liabilities: [{ id: 21, name: 'Honda Civic Type R', value: 4000, rate: 0, depRate: 10, runningCost: 80, addedDate: '2026-06-01T00:00:00Z' }] }));
};
function glb() {   // a red pyramid, 2 m wide
  const pos = new Float32Array([0, 1, 0, -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), idx = new Uint16Array([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 1, 3, 2, 1, 4, 3]);
  const bin = Buffer.concat([Buffer.from(pos.buffer), Buffer.from(idx.buffer), Buffer.alloc((4 - (pos.byteLength + idx.byteLength) % 4) % 4)]);
  const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 0, 0, 1], metallicFactor: 0, roughnessFactor: 0.8 } }], buffers: [{ byteLength: bin.length }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pos.byteLength, target: 34962 }, { buffer: 0, byteOffset: pos.byteLength, byteLength: idx.byteLength, target: 34963 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 5, type: 'VEC3', min: [-1, 0, -1], max: [1, 1, 1] }, { bufferView: 1, componentType: 5123, count: idx.length, type: 'SCALAR' }] };
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const ch = (b, t) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(t, 4); return Buffer.concat([h, b]); };
  return Buffer.concat([head, ch(js, 0x4E4F534A), ch(bin, 0x004E4942)]);
}
// colour maths (WCAG 2.x)
const parse = c => { const m = String(c).match(/[\d.]+/g); return m ? { r: +m[0], g: +m[1], b: +m[2], a: m[3] == null ? 1 : +m[3] } : null; };
const hex = h => ({ r: parseInt(h.substr(1, 2), 16), g: parseInt(h.substr(3, 2), 16), b: parseInt(h.substr(5, 2), 16), a: 1 });
const lum = c => [c.r, c.g, c.b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const over = (f, bg) => ({ r: f.r * f.a + bg.r * (1 - f.a), g: f.g * f.a + bg.g * (1 - f.a), b: f.b * f.a + bg.b * (1 - f.a), a: 1 });
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const same = (a, b, t) => a && b && Math.abs(a.r - b.r) <= t && Math.abs(a.g - b.g) <= t && Math.abs(a.b - b.b) <= t;
const near = (a, b) => a && b && a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-3);
// option C, as the owner saw it on sheet_c (src/hb3d/house_gl.js DAYLIGHT and src/app/shell/daylight.css)
const SKY = ['#F7E4B8', '#F9ECCD', '#F9F1DF', '#E7EFEA', '#DCEAE6'];   // v0.96 batch F: the warmer golden hour
const C_PAL = { brick: [0.4, 0.79, 0.73], tile: [0.29, 0.62, 0.66], edge: [0.22, 0.38, 0.35], fog: [0.93, 0.92, 0.85, 0.38], shMin: 0.74, edgeK: 0.3 };   // v0.96 colour tune: lighter shading
const N_PAL = { brick: [0.267, 0.753, 0.725], tile: [0.2, 0.62, 0.74], edge: [0.01, 0.1, 0.1], shMin: 0.5, edgeK: 0.62 };   // Night (hb3d/brand.js BRAND_C), unchanged
// the Daylight category colours (shell/daylight.css --nwc-*) and the Night tokens they replace in Daylight (tokens.css, the stage block)
// v0.96 Daylight pass (owner, 30 Nov 2026: "make them more clear and vibrant to suit daylight mode"): the same hue families with more colour
const NWC = { cash: '#2A8D38', bizcash: '#D4501E', deposit: '#00868A', stocks: '#066B57', metals: '#957C00', crypto: '#1C82BE', inv: '#7A4FD0', debt: '#D7263D', liabval: '#B86A00', owed: '#2F5FCF', other: '#6B7075' };
const NWC_SERIES = { nw: '#00868A', debt: '#D7263D', inc: '#009600' }, NWC_DEBT2 = '#9A1730';
const NIGHT_CAT = { cash: '#3ECF8E', deposit: '#44C0B9', debt: '#E05C5C' };
const PAPER = '#F8FBFA', PLATE_ON = { r: 223, g: 226, b: 225, a: 1 };   // the Daylight label plate (paper at .9) at its darkest, over black
// CIEDE2000 (Sharma, Wu and Dalal 2005), sRGB D65
const lab = c => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, r = f(c.r), g = f(c.g), b = f(c.b);
  const X = (r * .4124 + g * .3576 + b * .1805) / .95047, Y = r * .2126 + g * .7152 + b * .0722, Z = (r * .0193 + g * .1192 + b * .9505) / 1.08883, q = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * q(Y) - 16, 500 * (q(X) - q(Y)), 200 * (q(Y) - q(Z))]; };
const de00 = (A, B) => { const [L1, a1, b1] = lab(A), [L2, a2, b2] = lab(B), rd = Math.PI / 180, p7 = x => Math.pow(x, 7), Cb = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = .5 * (1 - Math.sqrt(p7(Cb) / (p7(Cb) + p7(25))));
  const A1 = a1 * (1 + G), A2 = a2 * (1 + G), C1 = Math.hypot(A1, b1), C2 = Math.hypot(A2, b2); let h1 = Math.atan2(b1, A1) / rd, h2 = Math.atan2(b2, A2) / rd; if (h1 < 0) h1 += 360; if (h2 < 0) h2 += 360;
  let dh = h2 - h1; if (C1 * C2 === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin(dh / 2 * rd), Lb = (L1 + L2) / 2, Cpb = (C1 + C2) / 2; let hb = h1 + h2; if (C1 * C2 !== 0) { if (Math.abs(h1 - h2) > 180) hb = hb < 360 ? hb + 360 : hb - 360; hb /= 2; }
  const T = 1 - .17 * Math.cos((hb - 30) * rd) + .24 * Math.cos(2 * hb * rd) + .32 * Math.cos((3 * hb + 6) * rd) - .2 * Math.cos((4 * hb - 63) * rd), th = 30 * Math.exp(-Math.pow((hb - 275) / 25, 2)), RC = 2 * Math.sqrt(p7(Cpb) / (p7(Cpb) + p7(25)));
  const SL = 1 + .015 * Math.pow(Lb - 50, 2) / Math.sqrt(20 + Math.pow(Lb - 50, 2)), SC = 1 + .045 * Cpb, SH = 1 + .015 * Cpb * T, RT = -Math.sin(2 * th * rd) * RC;
  return Math.sqrt(Math.pow(dL / SL, 2) + Math.pow(dC / SC, 2) + Math.pow(dH / SH, 2) + RT * (dC / SC) * (dH / SH)); };
const DE_MIN = 12, NONTEXT = 3;
// a block's lit top face (nw3d engine drawBox: colour x (shMin .5 + .5 x light), light .70 on the top) at the scenes' lightest fill (.8) over the sky
const face = (c, bg) => over({ r: c.r * .8509, g: c.g * .8509, b: c.b * .8509, a: .8 }, bg);
const rgbOf = s => { if (!s) return null; s = String(s).trim(); if (s[0] === '#') return hex(s); const m = s.match(/[\d.]+/g); return m ? { r: +m[0], g: +m[1], b: +m[2], a: 1 } : null; };
const hx = c => '#' + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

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
    const names = ['uBrick', 'uTile', 'uEdge', 'uFog', 'uShMin', 'uEdgeK'].filter(n => v.R && v.R.U[n]);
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
  ok(SKY.every(h => { const c = hex(h); return d.img.includes('rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')'); }) && /rgba\(214, 128, 36, 0\.3\)/.test(d.img), 'Daylight: the stage sky is cream into soft teal with the gold sun (' + d.img.slice(0, 90) + '...)');
  ok(near(d.u.uBrick, C_PAL.brick) && near(d.u.uTile, C_PAL.tile) && near(d.u.uEdge, C_PAL.edge), 'Daylight: the lighter teal brick, tile and edge uniforms (brick ' + JSON.stringify(d.u.uBrick) + ', tile ' + JSON.stringify(d.u.uTile) + ', edge ' + JSON.stringify(d.u.uEdge) + ')');
  ok(Math.abs(d.u.uShMin - C_PAL.shMin) < 1e-3 && Math.abs(d.u.uEdgeK - C_PAL.edgeK) < 1e-3, 'Daylight: lighter house shading, the shaded side at ' + d.u.uShMin + ' (was .62) and a softer bevel ' + d.u.uEdgeK + ' (was .4)');
  { const L = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; ok(L(d.u.uBrick) > L([0.344, 0.755, 0.688]) && d.u.uBrick[1] > d.u.uBrick[0] && d.u.uBrick[2] > d.u.uBrick[0], 'Daylight: the brick is lighter and still teal (' + JSON.stringify(d.u.uBrick) + ')'); }
  ok(near(d.u.uFog, C_PAL.fog), 'Daylight: the far-side haze is on (' + JSON.stringify(d.u.uFog) + ')');
  ok(d.pad && d.pad[3] > 100 && d.pad[0] >= d.pad[1] && d.pad[1] >= d.pad[2] && d.pad[0] > 200, 'Daylight: the ground pad under the house is warm cream (' + JSON.stringify(d.pad) + ')');
  const capC = parse(d.cap), capB = parse(d.capBg);
  ok(same(capC, hex('#1E4A48'), 1) && capB && capB.a > 0.8 && same(capB, hex('#F8FBFA'), 1), 'Daylight: the caption is #1E4A48 on a frosted paper strip (' + d.cap + ' on ' + d.capBg + ')');
  ok(same(parse(d.chip), hex('#60480B'), 1) && same(parse(d.chipS), hex('#0B1F22'), 1) && Math.min(...SKY.map(h => cr(hex('#60480B'), hex(h)))) >= 4.5, 'Daylight: "House type" in dark ink, the type in thin gold #60480B, >= 4.5:1 on the sky (second phone check, 30 Nov 2026) (' + d.chip + ')');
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
  ok(same({ r: still.top[0], g: still.top[1], b: still.top[2] }, hex('#F7E4B8'), 6) && still.bot[1] > still.bot[0], 'Daylight: the still picture has the golden hour sky (top ' + still.top.slice(0, 3) + ', bottom ' + still.bot.slice(0, 3) + ')');
  // the still's shaded faces follow the 3D's shMin: the same house drawn at the old .5 shading comes out darker
  const stillSh = await p.evaluate(async () => { const cv = document.getElementById('hbStill'), P = HB3D.DAYLIGHT.pal, keep = P.shMin;
    const dark = async () => { cv._key = null; hbStill(); await new Promise(r => setTimeout(r, 400)); const g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height).data; let n = 0, s = 0;
      for (let i = 0; i < d.length; i += 16) { const l = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; if (d[i + 1] > d[i] + 25 && d[i + 2] > d[i] + 15) { n++; s += l; } } return n ? s / n : 0; };
    const now = await dark(); P.shMin = 0.5; const old = await dark(); P.shMin = keep; cv._key = null; hbStill(); return { now, old, sh: keep }; });
  ok(stillSh.sh === C_PAL.shMin && stillSh.now > stillSh.old + 10, 'Daylight: the still picture shades as lightly as the 3D (teal faces ' + stillSh.now.toFixed(1) + ' vs ' + stillSh.old.toFixed(1) + ' at the old shading)');
  await p.context().close();

  // ── 2. Daylight, Level 2 (paying the mortgage), 390 px: same environment, same ink, no sideways scroll ──
  const l2 = { saved: 37500, target: 250000, houseType: 'terraced', houseMode: 'purchased', depositPct: 15, mortgageBalance: 191250, valuation: 250000, purchase: { price: 250000, deposit: 37500, depositTarget: 37500, date: '2026-10-01' }, deposits: [{ amount: 37500, date: '01/10/2026' }], prices: { terraced: 250000 }, calc: { over: 300, _set: true, price: 250000, dep: 37500, bal: 212500, val: 250000 } };   // as tests/test_hb3d_levels.js
  p = await house(390, 'light', l2); d = await looks(p);
  const sx = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const l2mode = await p.evaluate(() => hbSceneMode().mode);
  ok(l2mode === 'equity' && d.day === 'golden' && near(d.u.uBrick, C_PAL.brick) && same(parse(d.cap), hex('#1E4A48'), 1), 'Daylight 390 px, Level 2 (' + l2mode + '): the golden hour stage and the dark ink caption (' + d.cap + ')');
  ok(near(d.u.uBrick, C_PAL.brick) && Math.abs(d.u.uShMin - C_PAL.shMin) < 1e-3, 'Daylight Level 2: the same lighter shading');
  const l2look = await p.evaluate(() => { const v = HB3D.viewer; return { vc: v._Vc, n: v._hg && v._hg.N }; });
  ok(l2look.vc > 0, 'Daylight Level 2: the paid share is drawn in real colours, the rest as the outline (colour units ' + l2look.vc + ')');
  const bk2 = await behind(p, '#hb3d-cap'); if (bk2) { const w = worst(parse(d.cap), bk2, parse(d.capBg)); ok(w >= 4.5, 'Daylight 390 px: caption >= 4.5:1 over the scene (worst ' + w.toFixed(2) + ')'); }
  ok(sx <= 1, 'Daylight 390 px: no sideways scroll (' + sx + ')');
  await p.context().close();

  // ── 3. Night, 1100 px: exactly today's values ──
  p = await house(1100, 'dark', semi); const n = await looks(p);
  ok(n.day == null, 'Night: no Daylight environment');
  ok(n.img === 'none' || !/247, 228, 184/.test(n.img), 'Night: the stage has no golden hour sky (' + n.img.slice(0, 60) + ')');
  ok(near(n.u.uBrick, [0.267, 0.753, 0.725]) && (!n.u.uFog || n.u.uFog.every(x => x === 0)), 'Night: the brick uniform is today\'s and the haze is off (' + JSON.stringify(n.u.uBrick) + ', fog ' + JSON.stringify(n.u.uFog) + ')');
  ok(near(n.u.uTile, N_PAL.tile) && near(n.u.uEdge, N_PAL.edge) && Math.abs(n.u.uShMin - N_PAL.shMin) < 1e-3 && Math.abs(n.u.uEdgeK - N_PAL.edgeK) < 1e-3, 'Night: tile, edge, shading and bevel unchanged (' + JSON.stringify([n.u.uTile, n.u.uEdge, n.u.uShMin, n.u.uEdgeK]) + ')');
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
    await q.addInitScript(() => { window.__txt = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t) { const id = this.canvas && this.canvas.id; if (/nw3d-(hero|trk)-cv/.test(id || '') && window.__txt.length < 4000) window.__txt.push({ id, t: String(t), f: String(this.fillStyle) }); return f.apply(this, arguments); };
      /* v0.96 colour tune: the label plates (fillRect on the scene), the block fills of the progress blocks, the graph's line colours */
      window.__plate = new Set(); window.__trkFill = new Set(); window.__graph = new Set(); const P = CanvasRenderingContext2D.prototype, fr = P.fillRect, fl = P.fill, sk = P.stroke;
      P.fillRect = function () { if (this.canvas && this.canvas.id === 'nw3d-hero-cv' && window.__plate.size < 50) window.__plate.add(String(this.fillStyle)); return fr.apply(this, arguments); };
      P.fill = function () { if (this.canvas && this.canvas.id === 'nw3d-trk-cv' && window.__trkFill.size < 3000) window.__trkFill.add(String(this.fillStyle)); return fl.apply(this, arguments); };
      P.stroke = function () { if (this.canvas && this.canvas.id === 'nwChart' && window.__graph.size < 200) window.__graph.add(String(this.strokeStyle)); return sk.apply(this, arguments); }; });
    await q.goto(INDEX); await q.waitForTimeout(1500);
    await q.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await q.evaluate(() => { showTab('overview'); try { nw3d.setMain('3d', true); } catch (e) {} });
    for (const id of ['nw3d-hero-stage', 'nw3d-trk-stage']) { await q.evaluate(i => { const e = document.getElementById(i); if (e) e.scrollIntoView({ block: 'center' }); }, id); await q.waitForTimeout(2500); }
    const r = await q.evaluate(() => { const s = id => { const e = document.getElementById(id); return e ? getComputedStyle(e) : null; }, h = s('nw3d-hero-stage'), t = s('nw3d-trk-stage'), btn = document.querySelector('#nw3d-hero-stage .nw3d-hud button');
      const pick = re => { const x = window.__txt.filter(o => re.test(o.t)); return x.length ? x[x.length - 1] : null; };
      return { hero: h && h.backgroundImage, trk: t && t.backgroundImage, teal: h && h.getPropertyValue('--teal').trim(), btn: btn && getComputedStyle(btn).color, btnBg: btn && getComputedStyle(btn).backgroundColor,
        today: pick(/^TODAY$/), month: window.__txt.filter(o => o.id === 'nw3d-trk-cv' && /^[A-Z][a-z]{2} '\d\d$/.test(o.t) && !/^#(1a1400|f8fbfa)$/i.test(o.f)).slice(-1)[0] || null, /* the month names on the floor, not the read-out box (gold at Night, teal in Daylight since batch F) */ texts: Array.from(new Set(window.__txt.filter(o => o.id === 'nw3d-trk-cv').map(o => o.t + '|' + o.f))).slice(0, 12), tag: pick(/^(NET WORTH|OUT OF THE RED|IN THE RED)$/), fig: pick(/£/), n: window.__txt.length,
        cols: nw3d.sceneData().cols.map(c => ({ key: c.key, short: c.short, col: c.col, segs: c.segs ? c.segs.map(x => x.col) : null })), plates: Array.from(window.__plate), trkFill: Array.from(window.__trkFill),
        names: window.__txt.filter(o => o.id === 'nw3d-hero-cv' && !/£|^(NET WORTH|OUT OF THE RED|IN THE RED)$/.test(o.t)).map(o => o.t + '|' + o.f).filter((x, i, a) => a.indexOf(x) === i),
        tokens: Object.fromEntries(['cash', 'bizcash', 'deposit', 'stocks', 'metals', 'crypto', 'inv', 'debt', 'debt2', 'liabval', 'owed', 'other', 'nw', 'inc'].map(k => [k, h.getPropertyValue('--nwc-' + k + '-rgb').trim()])) };
    });
    await q.evaluate(() => { nw3d.setMain('graph', true); document.getElementById('nwChart').scrollIntoView({ block: 'center' }); }); await q.waitForTimeout(900);
    r.graph = await q.evaluate(() => Array.from(window.__graph)); r.legend = await q.evaluate(() => Array.from(document.querySelectorAll('.ov-legend .ov-legend-dot')).slice(0, 3).map(e => getComputedStyle(e).backgroundColor));
    await q.context().close(); return r;
  };
  const nd = await nw('light'), nn = await nw('dark');
  console.log('progress words: ' + JSON.stringify(nd.texts));
  ok(nd.hero && SKY.every(h => { const c = hex(h); return nd.hero.includes('rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')'); }) && nd.trk === nd.hero, 'Daylight: Net worth in 3D and its progress blocks stand in the golden hour sky (' + (nd.hero || '').slice(0, 70) + '...)');
  ok(nd.teal.toUpperCase() === '#185550' && same(parse(nd.btn), hex('#185550'), 1) && cr(parse(nd.btn), over(parse(nd.btnBg), hex('#FFF6DD'))) >= 4.5, 'Daylight: the net worth zoom buttons are #185550 on white (' + nd.btn + ' on ' + nd.btnBg + ')');
  ok(nd.month && /^#3a5052$/i.test(nd.month.f) && Math.min(...SKY.map(h => cr(hex('#3A5052'), hex(h)))) >= 4.5, 'Daylight: month names on the sky are #3A5052, >= 4.5:1 (' + (nd.month && nd.month.t + ' ' + nd.month.f) + ')');
  ok(nd.today && /^#60480b$/i.test(nd.today.f) && Math.min(...SKY.map(h => cr(hex('#60480B'), hex(h)))) >= 4.5, 'Daylight: TODAY on the sky is #60480B, >= 4.5:1 (' + (nd.today && nd.today.f) + ')');
  ok(nd.tag && nn.tag && /^#f8fbfa$/i.test(nd.tag.f) && /^#1a1400$/i.test(nn.tag.f) && nd.fig && nn.fig && nd.fig.t === nn.fig.t, 'the figures are the same in both lights; the tag is a teal box with light ink in Daylight (batch F), gold at Night (' + (nd.fig && nd.fig.t + ' ' + nd.fig.f) + ')');
  ok(!/247, 228, 184/.test(nn.hero || '') && nn.teal.toUpperCase() === '#44C0B9', 'Night: Net worth in 3D keeps today\'s stage (' + nn.teal + ')');
  ok(nn.month && /168,\s*176,\s*176/.test(nn.month.f) && nn.today && /^#e8c56a$/i.test(nn.today.f), 'Night: month names and TODAY are today\'s colours (' + (nn.month && nn.month.f) + ', ' + (nn.today && nn.today.f) + ')');


  // ── 5. the Daylight category colours (v0.96 colour tune): distinct, readable, in use; Night as before ──
  const keys = Object.keys(NWC);
  ok(keys.every(k => nd.tokens[k] === [hex(NWC[k]).r, hex(NWC[k]).g, hex(NWC[k]).b].join(' ')) && nd.tokens.debt2 === '154 23 48', 'Daylight: the category colours are the tuned ones (' + keys.map(k => k + ' ' + NWC[k]).join(', ') + ')');
  ok(Object.values(nn.tokens).every(v => v === ''), 'Night: no Daylight category colours on the stage (' + JSON.stringify(nn.tokens).slice(0, 60) + ')');
  let worstDE = { d: 99 }; for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) { const dd = de00(hex(NWC[keys[i]]), hex(NWC[keys[j]])); if (dd < worstDE.d) worstDE = { d: dd, p: keys[i] + '/' + keys[j] }; }
  ok(worstDE.d >= DE_MIN, 'Daylight: every pair of categories is at least CIEDE2000 ' + DE_MIN + ' apart (closest ' + worstDE.p + ' ' + worstDE.d.toFixed(1) + ')');
  { const sr = Object.values(NWC_SERIES); let w = 99; for (let i = 0; i < sr.length; i++) for (let j = i + 1; j < sr.length; j++) w = Math.min(w, de00(hex(sr[i]), hex(sr[j])));
    ok(w >= DE_MIN, 'Daylight: net worth, debt and income are at least CIEDE2000 ' + DE_MIN + ' apart (closest ' + w.toFixed(1) + ')'); }
  const all = Object.assign({}, NWC, { debt2: NWC_DEBT2 }), bgs = SKY.concat([PAPER]).map(hex);
  const nt = Object.keys(all).map(k => ({ k, w: Math.min(...bgs.map(bg => Math.min(cr(hex(all[k]), bg), cr(face(hex(all[k]), bg), bg)))) }));
  const ntW = nt.reduce((a, b) => a.w < b.w ? a : b);
  ok(ntW.w >= NONTEXT, 'Daylight: every category colour is >= 3:1 on each sky stop and on paper, the lit top face included (lowest ' + ntW.k + ' ' + ntW.w.toFixed(2) + ':1)');
  const byKey = Object.fromEntries(nd.cols.map(c => [c.key, c]));
  ok(byKey.cash && hx({ r: byKey.cash.col[0], g: byKey.cash.col[1], b: byKey.cash.col[2] }) === NWC.cash && byKey.deposit && hx({ r: byKey.deposit.col[0], g: byKey.deposit.col[1], b: byKey.deposit.col[2] }) === NWC.deposit,
    'Daylight: Net worth in 3D draws cash and the house deposit in the tuned colours (' + JSON.stringify(nd.cols.map(c => c.key + ' ' + c.col)) + ')');
  const dcol = nd.cols.find(c => c.key === 'debt:loan'); ok(dcol && hx({ r: dcol.col[0], g: dcol.col[1], b: dcol.col[2] }) === NWC.debt, 'Daylight: the debt column is the tuned red (' + (dcol && dcol.col) + ')');
  const nByKey = Object.fromEntries(nn.cols.map(c => [c.key, c]));
  ok(['cash', 'deposit'].every(k => nByKey[k] && hx({ r: nByKey[k].col[0], g: nByKey[k].col[1], b: nByKey[k].col[2] }) === NIGHT_CAT[k]) && hx({ r: nn.cols.find(c => c.key === 'debt:loan').col[0], g: nn.cols.find(c => c.key === 'debt:loan').col[1], b: nn.cols.find(c => c.key === 'debt:loan').col[2] }) === NIGHT_CAT.debt,
    'Night: Net worth in 3D keeps today\'s colours (' + JSON.stringify(nn.cols.map(c => c.key + ' ' + c.col)) + ')');
  // the names on the floor: paper plates in Daylight, each name >= 4.5:1 on the plate at its darkest (the "House deposit" plate QC flagged)
  ok(nd.plates.filter(x => !/CanvasGradient/.test(x)).length && nd.plates.filter(x => !/CanvasGradient/.test(x)).every(x => /248, 251, 250, 0\.9/.test(x)),   /* the horizon (batch F) is a gradient fill, not a plate */ 'Daylight: the name plates are paper (' + nd.plates.join(' ') + ')');
  const nm = nd.names.map(x => { const [t, f] = x.split('|'); return { t, f, c: cr(rgbOf(f), PLATE_ON) }; }), dep = nm.find(x => /House deposit/.test(x.t)), nmW = nm.length ? nm.reduce((a, b) => a.c < b.c ? a : b) : null;
  ok(dep && dep.c >= 4.5, 'Daylight: "House deposit" reads at >= 4.5:1 on its plate (' + (dep && dep.f + ', ' + dep.c.toFixed(2)) + ':1)');
  ok(nmW && nmW.c >= 4.5, 'Daylight: every name on the floor >= 4.5:1 on its plate (lowest ' + (nmW && nmW.t + ' ' + nmW.c.toFixed(2)) + ':1; ' + nm.map(x => x.t + ' ' + x.f).join(', ') + ')');
  ok(nn.plates.some(x => /rgba\(8, 8, 8, 0\.72\)/.test(x)), 'Night: the name plates are today\'s dark ones (' + nn.plates.join(' ') + ')');
  // the progress blocks: net worth, debt and income in the tuned colours (their lit top face, as the engine shades it)
  const top = h => { const c = hex(h); return 'rgba(' + [c.r, c.g, c.b].map(v => (v * (.5 + .5 * (.7 / Math.hypot(-.45, .7, .55)))) | 0).join(', ') + ','; };
  const hasTop = (fills, h) => fills.some(f => f.replace(/\s/g, '').startsWith(top(h).replace(/\s/g, '')));
  ok(hasTop(nd.trkFill, NWC_SERIES.nw) && hasTop(nd.trkFill, NWC_SERIES.debt) && hasTop(nd.trkFill, NWC_SERIES.inc), 'Daylight: the progress blocks are net worth ' + NWC_SERIES.nw + ', debt ' + NWC_SERIES.debt + ', income ' + NWC_SERIES.inc);
  ok(hasTop(nn.trkFill, '#44C0B9') && hasTop(nn.trkFill, '#E05C5C') && hasTop(nn.trkFill, '#46FF5A'), 'Night: the progress blocks are teal, red and the neon income green (owner, 30 Nov)');
  // Net worth over time (the graph): the same three colours in Daylight, its legend too; Night today's tokens
  const gset = nd.graph.map(x => x.toUpperCase()), nset = nn.graph.map(x => x.toUpperCase());
  ok(Object.values(NWC_SERIES).every(h => gset.includes(h)), 'Daylight: Net worth over time draws net worth, debt and income in the tuned colours (' + nd.graph.slice(0, 8).join(' ') + ')');
  ok(['#44C0B9', '#E05C5C', '#46FF5A'].every(h => nset.includes(h)), 'Night: Net worth over time keeps teal and red, income is the neon green (' + nn.graph.slice(0, 8).join(' ') + ')');
  ok(nd.legend.length === 3 && nd.legend.map(c => hx(rgbOf(c))).join() === [NWC_SERIES.nw, NWC_SERIES.debt, NWC_SERIES.inc].join(), 'Daylight: the graph key matches its lines (' + nd.legend.join(' ') + ')');
  ok(nn.legend.length === 3 && nn.legend.map(c => hx(rgbOf(c))).join() === '#44C0B9,#E05C5C,#46FF5A', 'Night: the graph key is teal, red, neon green (' + nn.legend.join(' ') + ')');

  // ── 6. the Liabilities and Wealth inventory viewers stand in the golden hour light in Daylight (v0.96 colour tune); Night as before ──
  const item = async theme => {
    const q = await ctxOf(1100, theme, `(${iseed.toString()})(${JSON.stringify(theme)})`);
    await q.goto(INDEX); await q.waitForTimeout(1500); await q.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await q.evaluate(() => showTab('assets')); await q.waitForTimeout(300);
    await q.evaluate(() => i3dPick('li', 21)); await q.waitForTimeout(300);
    await q.setInputFiles('#i3d-modal input[type=file]', { name: 'm.glb', mimeType: 'model/gltf-binary', buffer: glb() });
    await q.waitForFunction(() => window._i3dView && _i3dView.ctl, null, { timeout: 20000 }).catch(() => {});
    await q.evaluate(() => i3dClose()); await q.waitForTimeout(300);
    await q.evaluate(() => liExpand(21)); await q.waitForFunction(() => window._i3dView && _i3dView.ctl && _i3dView.env, null, { timeout: 20000 }).catch(() => {}); await q.waitForTimeout(900);
    const r = await q.evaluate(() => { const st = document.getElementById('i3d-stage'), cs = st && getComputedStyle(st), af = st && getComputedStyle(st, '::after'), V = window._i3dView, E = V && V.env, o = {};
      if (E) E.traverse(x => { if (x.isLineSegments && !x.name) o.grid = { blend: x.material.blending, a: x.geometry.attributes.color.itemSize, c: Array.from(x.geometry.attributes.color.array.slice(0, 4)) };
        if (x.name === 'footprint') o.foot = x.material.color.getHexString(); if (x.name === 'ping') o.ping = { c: x.material.color.getHexString(), blend: x.material.blending };
        if (x.isMesh && x.material.uniforms && x.material.uniforms.uC) o.glow = x.material.uniforms.uC.value.getHexString(); });
      const btn = st && st.querySelector('.hud-btn'), cap = st && st.querySelector('.i3d-cap');
      return { img: cs && cs.backgroundImage, bgc: cs && cs.backgroundColor, scan: af && af.backgroundImage, day: E && E.userData.day, env: o, btn: btn && getComputedStyle(btn).color, btnBg: btn && getComputedStyle(btn, '::before').backgroundColor,
        bar: st && st.querySelector('.hud-bar') && getComputedStyle(st.querySelector('.hud-bar')).backgroundColor, cap: cap && getComputedStyle(cap).color, capBg: cap && getComputedStyle(cap).backgroundColor };
    });
    await q.context().close(); return r;
  };
  const iD = await item('light'), iN = await item('dark');
  ok(iD.img && ['#F7E4B8', '#F9ECCD', '#F9F1DF', '#E7EFEA', '#DCEAE6'].every(h => { const c = hex(h); return iD.img.includes('rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')'); }) && /rgba\(214, 128, 36, 0\.3\)/.test(iD.img) && iD.scan === 'none',   /* batch F (owner, 1 Dec 2026, after round 2 item 55): the warmer golden hour on every viewport */ 'Daylight: the item viewer stands in the House Builder\'s golden hour sky, no scan lines (' + (iD.img || '').slice(0, 70) + '...)');
  ok(iD.day === true && iD.env.glow === 'f4f8f4' && iD.env.foot === '006b67' && iD.env.ping && iD.env.ping.c === 'b8862e' && iD.env.ping.blend === 1 && iD.env.grid && iD.env.grid.blend === 1 && iD.env.grid.a === 4 && Math.abs(iD.env.grid.c[3] - 0.5 * (1 - 5 / 6.5)) < 1e-3,   /* batch F: the darker teal grid at .5 */
    'Daylight: the item ground is the House Builder\'s golden hour one: cream pad, soft teal grid, deep teal footprint, deeper gold ping (' + JSON.stringify(iD.env) + ')');
  ok(same(parse(iD.btn), hex('#185550'), 1) && same(parse(iD.btnBg), hex('#FFFFFF'), 1) && cr(parse(iD.btn), hex('#FFFFFF')) >= 4.5, 'Daylight: the item camera pill is the House Builder\'s, white with #185550 icons (' + iD.btn + ' on ' + iD.btnBg + ')');
  if (iD.cap) ok(same(parse(iD.cap), hex('#1E4A48'), 1) && cr(parse(iD.cap), over(parse(iD.capBg), hex('#FFF6DD'))) >= 4.5, 'Daylight: the item caption is dark ink on a paper strip (' + iD.cap + ' on ' + iD.capBg + ')');
  ok(iN.day === false && iN.env.glow === '44c0b9' && iN.env.grid && iN.env.grid.blend === 2 && iN.env.grid.a === 3 && iN.env.ping && iN.env.ping.c === 'e8c56a' && iN.env.ping.blend === 2 && !/247, 228, 184/.test(iN.img || '') && iN.scan !== 'none' && same(parse(iN.btn), hex('#44C0B9'), 1),
    'Night: the item viewer keeps today\'s stage, teal glow and additive grid (' + JSON.stringify(iN.env) + ', ' + iN.btn + ')');

  ok(!errs.length, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack || e); process.exit(1); });
