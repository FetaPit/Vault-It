// v0.96 Daylight pass from the phone check (owner, 30 Nov 2026, dictated: "not all of the viewports are in daylight mode ... all of the assets and
// liabilities viewports, they need to be daylight, even the preview ... the cache tab, that viewport needs to be daylight, plus the budget, where your
// money flows ... the icons on the top, the menu tab, create a daylight version of those ... adjust the X values and make them more clear and vibrant
// to suit daylight mode ... the budget colour scheme, also needs to change just to daylight mode ... these X value changes are only for daylight mode
// ... the icon in the top right of the House Builder tab needs to be smaller on tablet and mobile and not be on a slate, just be the circle").
// Checks, Daylight against Night (Night must be today's, value for value):
//  1. the cash flow tree map (Overview) and the Budget 3D stand in the golden hour sky; their chips are paper with ink names
//  2. the cash coins stage: golden hour sky, cream floor, deep teal grid, fog into the sky; the account flags are paper
//  3. a Liabilities tile's still picture is redrawn in Daylight on the golden hour ground (not saved: the item keeps its own picture)
//  4. the six budget groups take their own Daylight colours (fill >= 3:1, text >= 4.5:1 on paper) wherever a group shows; Night unchanged
//  5. the header and the main tab bar have a Daylight version (light bar, readable icons); Night unchanged
//  6. the House Builder's top right house type icon is a plain circle (no tile) and smaller on phone and tablet, in both themes (tests/test_v091r2_house_type.js has the rest)
// Run: node tests/test_v096_daylight_pass.js   (VI_INDEX=/path/to/index.html tests another copy)
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const parse = c => { const m = String(c).match(/[\d.]+/g); return m ? { r: +m[0], g: +m[1], b: +m[2], a: m[3] == null ? 1 : +m[3] } : null; };
const hex = h => ({ r: parseInt(h.substr(1, 2), 16), g: parseInt(h.substr(3, 2), 16), b: parseInt(h.substr(5, 2), 16), a: 1 });
const lum = c => [c.r, c.g, c.b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const same = (a, b, t) => a && b && Math.abs(a.r - b.r) <= t && Math.abs(a.g - b.g) <= t && Math.abs(a.b - b.b) <= t;
const SKY = ['#F7E4B8', '#F9ECCD', '#F9F1DF', '#E7EFEA', '#DCEAE6'];   // v0.96 batch F: the warmer golden hour
const skyIn = img => !!img && SKY.every(h => { const c = hex(h); return img.includes('rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')'); });
// the budget groups: Night tokens (tokens.css, Daylight block before this pass) and the new Daylight fills and text colours (shell/daylight.css)
// v0.96 round 2 (owner, 30 Nov night: 'toned down ... more distinct'): Pedro's computed set, docs/briefs/v096-round2-plan.md
const CAT_D = { ce: '#CF5B6F', ve: '#C76820', cn: '#A17C10', vn: '#6E8B28', sv: '#33925D', iv: '#258F93' };
const CAT_TX = { ce: '#B8354B', ve: '#9D531A', cn: '#7F620D', vn: '#576E20', sv: '#297349', iv: '#1D7174' };
const CAT_N = { ce: '#E5535F', ve: '#FFA38A', cn: '#F59E0B', vn: '#F5DC4A', sv: '#3ECF8E', iv: '#3FB585' };
const PAPERS = ['#F1F5F4', '#F8FBFA', '#FFFFFF'].concat(SKY).map(hex);
function glb() {   // a red pyramid, 2 m wide (as tests/test_v096_daylight_3d.js)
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
const seed = theme => {
  localStorage.setItem('vi-theme', theme); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('vi_pioneer', JSON.stringify({ active: true, email: 't@t.com' }));
  if (localStorage.getItem('pos_ov1')) return;
  localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ id: 1, name: 'Salary', amount: 2400, cat: 'salary' }],
    expenses: [{ id: 3, name: 'Rent', amount: 700, type: 'ce' }, { id: 4, name: 'Groceries', amount: 300, type: 've' }, { id: 5, name: 'Gym', amount: 40, type: 'cn' },
      { id: 6, name: 'Takeaways', amount: 120, type: 'vn' }, { id: 7, name: 'Emergency fund', amount: 200, type: 'sv' }, { id: 8, name: 'ISA', amount: 150, type: 'iv' }], snapshots: [] }));
  localStorage.setItem('pos_al1', JSON.stringify({ metals: { gold: 0, silver: 0, platinum: 0, palladium: 0 }, cashAccounts: [{ id: 1, name: 'Savings', type: 'Savings', balance: 1200, rate: 4 }],
    otherAssets: [], liabilities: [{ id: 21, name: 'Honda Civic Type R', value: 4000, rate: 0, depRate: 10, runningCost: 80, addedDate: '2026-06-01T00:00:00Z' }] }));
};

(async () => {
  const b = await chromium.launch(); const errs = [];
  const page = async (w, theme, opt) => {
    const ctx = await b.newContext(Object.assign({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', colorScheme: theme === 'light' ? 'light' : 'dark' }, opt || {}));
    await routeThree(ctx); const p = await ctx.newPage(); p.setDefaultTimeout(120000);
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.addInitScript(`(${seed.toString()})(${JSON.stringify(theme)})`);
    await p.goto(INDEX); await p.waitForTimeout(1500); await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    return p;
  };
  const run = async theme => {
    const R = {}, p = await page(1100, theme);
    // 1. cash flow tree map (Overview) and the budget groups' colours
    await p.evaluate(() => { showTab('overview'); const e = document.getElementById('cf3d-stage'); if (e) e.scrollIntoView({ block: 'center' }); });
    await p.waitForFunction(() => window.bd3d && bd3d.dashEngine() && bd3d.dashEngine().flags().some(f => f.style), null, { timeout: 30000 }).catch(() => {});
    R.cf = await p.evaluate(() => { const st = document.getElementById('cf3d-stage'), f = bd3d.dashEngine() ? bd3d.dashEngine().flags().filter(x => x.style) : [];
      return { img: st && getComputedStyle(st).backgroundImage, chip: f[0] && f[0].style.fill, name: f[0] && f[0].style.nameCol, amt: f.map(x => x.style.amtCol), cols: Object.fromEntries(f.map(x => [x.group, x.col])) }; });
    await p.evaluate(() => showTab('budget')); await p.waitForTimeout(700);
    R.bud = await p.evaluate(() => { const o = {}; document.querySelectorAll('.bd-tile[data-g]').forEach(t => { const s = getComputedStyle(t); o[t.dataset.g] = { c: s.getPropertyValue('--c').trim(), t: s.getPropertyValue('--t').trim() }; });
      const probe = v => { const sp = document.createElement('span'); sp.style.color = v; document.body.appendChild(sp); const c = getComputedStyle(sp).color; sp.remove(); return c; };
      const res = {}; Object.keys(CF_GROUPS).forEach(g => { res[g] = { col: probe(CF_GROUPS[g].col), tx: probe(CF_GROUPS[g].tx) }; });
      const chip = document.querySelector('#bd-sankey .cf-chip rect'), ctext = document.querySelector('#bd-sankey .cf-chip text');
      return { res, chip: chip && getComputedStyle(chip).fill, ctext: ctext && getComputedStyle(ctext).fill }; });
    // 2. the cash coins stage
    await p.evaluate(() => { showTab('assets'); showSubtab('assets', 'cash', document.querySelector('.subtab-btn[onclick*="cash"]')); const e = document.getElementById('cashSceneCard'); if (e) e.scrollIntoView({ block: 'center' }); });
    await p.waitForFunction(() => window.V3 && V3.cash && V3.cash.grid, null, { timeout: 90000 }).catch(() => {});
    R.cash = await p.evaluate(() => { const sc = document.querySelector('#cashSceneCard .scene'), V = V3.cash; if (!V || !V.grid) return null;
      const ch = sc.querySelector('.v3-chip');
      return { img: getComputedStyle(sc).backgroundImage, fog: V.sc.fog.color.getHexString(), grid: new THREE.Color().fromArray(V.grid.geometry.attributes.color.array, 0).getHexString(), day: V._day, chip: ch && getComputedStyle(ch).backgroundColor, chipTx: ch && getComputedStyle(ch).color }; });
    // 5. the header and tab bar
    R.nav = await p.evaluate(() => { const n = document.getElementById('topnav'), tb = document.querySelector('#topnav .tab-btn:not(.active)') || document.querySelector('.tab-btn:not(.active)'), ic = tb && tb.querySelector('svg');
      const bgOf = el => { while (el) { const c = getComputedStyle(el).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; el = el.parentElement; } return 'rgb(255, 255, 255)'; };
      return { bg: n && bgOf(n), tabBg: tb && bgOf(tb), icon: ic && getComputedStyle(ic).color, iconStroke: ic && getComputedStyle(ic).stroke }; });
    await p.context().close();
    // 3. a Liabilities tile's still picture
    const q = await page(1100, theme);
    await q.evaluate(() => showTab('assets')); await q.waitForTimeout(300);
    await q.evaluate(() => i3dPick('li', 21)); await q.waitForTimeout(300);
    await q.setInputFiles('#i3d-modal input[type=file]', { name: 'm.glb', mimeType: 'model/gltf-binary', buffer: glb() });
    await q.waitForFunction(() => window._i3dView && _i3dView.ctl, null, { timeout: 20000 }).catch(() => {});
    await q.evaluate(() => i3dClose()); await q.waitForTimeout(300);
    await q.evaluate(() => { showSubtab('assets', 'liabilities', document.querySelector('.subtab-btn[onclick*="liabilities"]')); renderAlTab && renderAlTab(); });
    await q.waitForTimeout(2500);
    R.tile = await q.evaluate(() => { const im = document.querySelector('img.i3d-thumb'), it = alState.liabilities.find(x => x.id === 21);
      if (!im) return null; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const px = Array.from(g.getImageData(4, 4, 1, 1).data);
      return { day: im.classList.contains('i3d-day'), same: im.getAttribute('src') === (it.model && it.model.thumb), saved: !!(it.model && it.model.thumb), corner: px, bg: getComputedStyle(im).backgroundImage }; });
    await q.context().close();
    // 6. the House Builder's house type icon at phone width
    const h = await page(390, theme, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await h.evaluate(() => showTab('house')); await h.waitForTimeout(2500);
    R.hb = await h.evaluate(() => { const c = document.querySelector('.hbt-chip-tok'), sl = c && c.querySelector('.hbt-chip-sl'), md = c && c.querySelector('.hbt-chip-med svg');
      return c ? { slate: !!(sl && sl.getBoundingClientRect().width > 0), med: md ? md.getBoundingClientRect().width : 0 } : null; });
    await h.context().close();
    return R;
  };
  const D = await run('light'), N = await run('dark');
  console.log('day: ' + JSON.stringify(D).slice(0, 900));
  console.log('night: ' + JSON.stringify(N).slice(0, 600));

  // 1. tree map
  ok(skyIn(D.cf.img), 'Daylight: the cash flow tree map stands in the golden hour sky (' + String(D.cf.img).slice(0, 60) + ')');
  ok(/248, ?251, ?250/.test(D.cf.chip || '') && /^#0B1F22$/i.test(D.cf.name || ''), 'Daylight: the tree map chips are paper with ink names (' + D.cf.chip + ', ' + D.cf.name + ')');
  ok(!skyIn(N.cf.img) && N.cf.chip === 'rgba(8,8,8,0.88)' && N.cf.name === '#E8E8E8', 'Night: the tree map keeps today\'s stage and black chips (' + N.cf.chip + ')');
  ok(D.cf.cols.ce && same({ r: D.cf.cols.ce[0], g: D.cf.cols.ce[1], b: D.cf.cols.ce[2] }, hex(CAT_D.ce), 1), 'Daylight: the tree map blocks take the Daylight budget colours (ce ' + D.cf.cols.ce + ')');
  ok(N.cf.cols.ce && same({ r: N.cf.cols.ce[0], g: N.cf.cols.ce[1], b: N.cf.cols.ce[2] }, hex(CAT_N.ce), 1), 'Night: the tree map blocks keep today\'s colours (ce ' + N.cf.cols.ce + ')');
  // 4. budget groups
  const keys = Object.keys(CAT_D);
  ok(keys.every(k => same(parse(D.bud.res[k].col), hex(CAT_D[k]), 1) && same(parse(D.bud.res[k].tx), hex(CAT_TX[k]), 1)), 'Daylight: the six budget groups use their Daylight fills and text colours (' + keys.map(k => k + ' ' + D.bud.res[k].col).join(', ') + ')');
  ok(keys.every(k => same(parse(N.bud.res[k].col), hex(CAT_N[k]), 1) && same(parse(N.bud.res[k].tx), hex(CAT_N[k]), 1)), 'Night: the budget groups keep today\'s colours (' + keys.map(k => k + ' ' + N.bud.res[k].col).join(', ') + ')');
  ok(keys.every(k => PAPERS.every(bg => cr(hex(CAT_D[k]), bg) >= 3)), 'Daylight: every budget fill is >= 3:1 on paper and the sky (lowest ' + Math.min(...keys.map(k => Math.min(...PAPERS.map(bg => cr(hex(CAT_D[k]), bg))))).toFixed(2) + ':1)');
  ok(keys.every(k => PAPERS.every(bg => cr(hex(CAT_TX[k]), bg) >= 4.5)), 'Daylight: every budget text colour is >= 4.5:1 on paper and the sky (lowest ' + Math.min(...keys.map(k => Math.min(...PAPERS.map(bg => cr(hex(CAT_TX[k]), bg))))).toFixed(2) + ':1)');
  ok(D.bud.chip && same(parse(D.bud.chip), hex('#F8FBFA'), 1) && same(parse(D.bud.ctext), hex('#0B1F22'), 1), 'Daylight: the "where your income flows" labels are paper chips with ink names (' + D.bud.chip + ', ' + D.bud.ctext + ')');
  ok(N.bud.chip && same(parse(N.bud.chip), hex('#080808'), 1), 'Night: the flow labels stay black (' + N.bud.chip + ')');
  // 2. cash
  ok(D.cash && skyIn(D.cash.img) && D.cash.day === true && D.cash.fog === 'c5d5cd' && D.cash.grid === '0b5f5b', 'Daylight: the cash coins stage stands in the golden hour light (' + JSON.stringify(D.cash) + ')');
  ok(D.cash && (!D.cash.chip || (/248, 251, 250/.test(D.cash.chip) && same(parse(D.cash.chipTx), hex('#0B1F22'), 1))), 'Daylight: the cash account flags are paper with ink text (' + (D.cash && D.cash.chip) + ')');
  ok(N.cash && !skyIn(N.cash.img) && N.cash.day === false && N.cash.fog === '080808' && N.cash.grid === '44c0b9', 'Night: the cash stage is today\'s (' + JSON.stringify(N.cash) + ')');
  // 3. item tile still picture
  ok(D.tile && D.tile.saved && D.tile.day && !D.tile.same && /214, 128, 36, 0\.3\)/.test(D.tile.bg) && (D.tile.corner[3] < 20 || [[197, 213, 205], [243, 214, 156]].some(h => Math.abs(D.tile.corner[0] - h[0]) < 14 && Math.abs(D.tile.corner[1] - h[1]) < 14 && Math.abs(D.tile.corner[2] - h[2]) < 14)),   /* batch F: the warmer sky, and the haze or the warm band may show in the corner */   /* round 2, items 55 and 56: the cooler sky (gold .16), and the horizon band may show in the corner */ 'Daylight: the Liabilities tile picture is redrawn on the golden hour ground, sky behind, saved picture kept (' + JSON.stringify(D.tile) + ')');
  ok(N.tile && N.tile.saved && !N.tile.day && N.tile.same && N.tile.corner[3] === 255 && N.tile.corner[0] < 40, 'Night: the tile shows the saved picture as before (' + JSON.stringify(N.tile && N.tile.corner) + ')');
  // 5. header and tab bar
  ok(D.nav.bg && lum(parse(D.nav.bg)) > .7, 'Daylight: the header bar is light (' + D.nav.bg + ')');
  ok(D.nav.tabBg && lum(parse(D.nav.tabBg)) > .7, 'Daylight: the main tab bar is light (' + D.nav.tabBg + ')');
  const icoC = parse(D.nav.icon); ok(icoC && cr(icoC, parse(D.nav.tabBg)) >= 3, 'Daylight: a tab icon reads at >= 3:1 on the bar (' + D.nav.icon + ' on ' + D.nav.tabBg + ')');
  ok(N.nav.bg && lum(parse(N.nav.bg)) < .1, 'Night: the header stays dark (' + N.nav.bg + ')');

  // 6. house type icon on a phone, both themes
  ok(D.hb && !D.hb.slate && D.hb.med >= 40 && D.hb.med <= 50 && N.hb && !N.hb.slate && N.hb.med >= 40 && N.hb.med <= 50, 'phone: the house type icon is the circle alone, no slate, 40 to 50 px (25% bigger, owner 1 Dec 2026), in Daylight and Night (' + JSON.stringify([D.hb, N.hb]) + ')');
  ok(!errs.length, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack || e); process.exit(1); });
