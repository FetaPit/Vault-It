// v0.96 round 2, items 31, 32, 39, 40, 41 (owner, 30 Nov night: "toned down ... more distinct"; Pedro's set, docs/briefs/v096-round2-plan.md):
// the six budget groups in Daylight: same hue family as Night (within 30 degrees), every pair at least CIEDE2000 15 apart, Night tokens untouched,
// and every surface that shows a group reads the same Daylight hex (chip, Budget tile, the 3D tree map blocks).
// Run: node tests/test_v096r2_budget_colours.js
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const hex = h => ({ r: parseInt(h.substr(1, 2), 16), g: parseInt(h.substr(3, 2), 16), b: parseInt(h.substr(5, 2), 16), a: 1 });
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
const DAY = { ce: '#CF5B6F', ve: '#C76820', cn: '#A17C10', vn: '#6E8B28', sv: '#33925D', iv: '#258F93' };
const NIGHT = { ce: '#E5535F', ve: '#FFA38A', cn: '#F59E0B', vn: '#F5DC4A', sv: '#3ECF8E', iv: '#3FB585' };
const hue = c => { const r = c.r / 255, g = c.g / 255, b = c.b / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 0; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; return h < 0 ? h + 360 : h; };   // HSL hue, as Pedro's plan measured it
const hdist = (a, b) => { const d = Math.abs(hue(a) - hue(b)) % 360; return d > 180 ? 360 - d : d; };
(async () => {
  const keys = Object.keys(DAY);
  ok(keys.every(k => hdist(hex(DAY[k]), hex(NIGHT[k])) <= 30), 'each Daylight group stays within 30 degrees of its Night hue (' + keys.map(k => k + ' ' + hdist(hex(DAY[k]), hex(NIGHT[k])).toFixed(0)).join(' ') + ')');
  let w = { d: 99 }; for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) { const d = de00(hex(DAY[keys[i]]), hex(DAY[keys[j]])); if (d < w.d) w = { d, p: keys[i] + '/' + keys[j] }; }
  ok(w.d >= 15, 'every pair of Daylight groups is at least CIEDE2000 15 apart (closest ' + w.p + ' ' + w.d.toFixed(1) + ')');
  const b = await chromium.launch(); const errs = [];
  const open = async theme => {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce', colorScheme: theme === 'light' ? 'light' : 'dark' }); await routeThree(ctx);
    const p = await ctx.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(t => { localStorage.setItem('vi-theme', t); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' })); localStorage.setItem('vi_view', 'advanced'); }, theme);
    await p.goto(INDEX); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#tester-welcome{display:none!important}' });
    return p;
  };
  const read = p => p.evaluate(() => { const probe = (v) => { const i = document.createElement('i'); i.style.color = v; document.body.appendChild(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    const o = {}; CF_GROUP_ORDER.forEach(k => { o[k] = { col: probe(CF_GROUPS[k].col), raw: getComputedStyle(document.documentElement).getPropertyValue('--cat-' + k).trim() }; });
    showTab('overview'); const st = typeof cfModel === 'function'; return { o, st }; });
  const hx = c => { const m = String(c).match(/\d+/g).map(Number); return '#' + m.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(); };
  const pd = await open('light'), D = await read(pd);
  ok(keys.every(k => hx(D.o[k].col) === DAY[k]), 'Daylight: CF_GROUPS (chips, Budget tiles, flow bars) read the new fills (' + keys.map(k => hx(D.o[k].col)).join(' ') + ')');
  const tm = await pd.evaluate(() => { try { return bd3d.data('cf3d-stage').groups.map(g => g.key + ':' + g.col.map(Math.round).join(',')); } catch (e) { return String(e); } });
  const asRgb = h => { const c = hex(h); return c.r + ',' + c.g + ',' + c.b; };
  ok(Array.isArray(tm) && keys.every(k => tm.indexOf(k + ':' + asRgb(DAY[k])) >= 0 || tm.every(x => x.indexOf(k + ':') !== 0)), 'Daylight: the 3D tree map blocks take the same fills (' + JSON.stringify(tm) + ')');
  const pn = await open('dark'), N = await read(pn);
  ok(keys.every(k => N.o[k].raw === ''), 'Night: no --cat-* set, so Night keeps its own tokens (' + keys.map(k => JSON.stringify(N.o[k].raw)).join(' ') + ')');
  ok(keys.every(k => hx(N.o[k].col) === NIGHT[k]), 'Night: the six groups are today\'s colours byte for byte (' + keys.map(k => hx(N.o[k].col)).join(' ') + ')');
  ok(!errs.length, 'no page errors (' + errs.slice(0, 2).join(' | ') + ')');
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e); process.exit(1); });
