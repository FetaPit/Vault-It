// v0.96 round 2, items 55 to 57 (owner, 1 Dec 2026; Pedro's plan docs/briefs/v096-round2-plan.md): the Wealth inventory and Liabilities viewports
// in Daylight are less yellow (a cooler pad, a grid at .34, the stage's gold glow at .16), have a far horizon as at Night (a ground disc, a sky band
// near the horizon and fog), and follow a theme switch: an open tile view and the full viewer rebuild their ground for the new light, tile
// pictures are redrawn, and the cash stage follows too. Back to Night restores Night.
// Run: node tests/test_v096r2_assets_daylight.js   (VI_INDEX=/path/to/index.html tests another copy)
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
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
const seed = () => {
  localStorage.setItem('vi-theme', 'dark'); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('vi_pioneer', JSON.stringify({ active: true, email: 't@t.com' }));
  if (!localStorage.getItem('pos_al1')) localStorage.setItem('pos_al1', JSON.stringify({ metals: { gold: 0, silver: 0, platinum: 0, palladium: 0 }, cashAccounts: [{ id: 1, name: 'Savings', type: 'Savings', balance: 1200, rate: 4 }],
    otherAssets: [{ id: 31, name: 'Gibson Les Paul', value: 3000 }], liabilities: [{ id: 21, name: 'Honda Civic Type R', value: 4000, rate: 0, depRate: 10, runningCost: 80, addedDate: '2026-06-01T00:00:00Z' }] }));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' });
  await routeThree(ctx); const p = await ctx.newPage(); p.setDefaultTimeout(120000);
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(seed);
  await p.goto(INDEX); await p.waitForTimeout(1500); await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
  await p.evaluate(() => showTab('assets')); await p.waitForTimeout(300);
  for (const [k, id] of [['wi', 31], ['li', 21]]) {
    await p.evaluate(([k, id]) => i3dPick(k, id), [k, id]); await p.waitForTimeout(300);
    await p.setInputFiles('#i3d-modal input[type=file]', { name: 'm.glb', mimeType: 'model/gltf-binary', buffer: glb() });
    await p.waitForFunction(() => window._i3dView && _i3dView.ctl, null, { timeout: 30000 }).catch(() => {});
    await p.evaluate(() => i3dClose()); await p.waitForTimeout(300);
  }
  // Night: open the Wealth inventory tile's live view
  await p.evaluate(() => { showSubtab('assets', 'other', document.querySelector('.subtab-btn[onclick*="other"]')); renderAlTab(); }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const im = document.querySelector('#other-assets-list img.i3d-thumb'); i3dLive('wi', 31, im, true, true); });
  await p.waitForFunction(() => window._i3dLive && _i3dLive.view && _i3dLive.view.env, null, { timeout: 30000 }).catch(() => {});
  const read = () => p.evaluate(() => { const v = window._i3dLive && _i3dLive.view, E = v && v.env, o = {};
    if (E) E.traverse(x => { if (x.isLineSegments && !x.name && x.geometry.attributes.color.itemSize === 4) o.gridA = x.geometry.attributes.color.array[3]; if (x.isMesh && x.material.uniforms && x.material.uniforms.uC) o.glow = x.material.uniforms.uC.value.getHexString(); });
    const live = document.querySelector('.wi-img-area .i3d-live'), cs = live && getComputedStyle(live);
    return { day: E && E.userData.day, fog: !!(v && v.sc.fog), horizon: !!(E && E.getObjectByName('horizon-ground') && E.getObjectByName('horizon-sky')), gridA: o.gridA, glow: o.glow,
      bg: cs && cs.backgroundImage, thumbs: [...document.querySelectorAll('img.i3d-thumb')].map(i => i.classList.contains('i3d-day')), cash: window.V3 && V3.cash ? V3.cash._day : null }; });
  const n0 = await read();
  ok(n0.day === false && !n0.horizon && !n0.fog, 'Night: the open tile view stands on the Night ground (' + JSON.stringify(n0) + ')');
  // switch to Daylight with the view open (the owner's bug: the small viewports stayed Night)
  await p.evaluate(() => viToggleTheme()); await p.waitForTimeout(2500);
  const d = await read();
  ok(d.day === true, 'Daylight after the switch: the open tile view rebuilt its ground in the Daylight look (' + d.day + ')');
  ok(d.glow === 'f4f8f4' && d.gridA >= 0.3 * (1 - 5 / 6.5) - 1e-6, 'Daylight: a cooler pad (#F4F8F4) and a grid at .34 so the floor reads (' + d.glow + ', centre-line alpha ' + d.gridA + ')');
  ok(d.horizon && d.fog, 'Daylight: a far horizon: ground disc, sky band and fog');
  ok(d.bg && !/0\.42\)/.test(d.bg) && /214, 128, 36, 0\.3\)/.test(d.bg), 'Daylight: the stage sky is the batch F golden hour (owner, 1 Dec, after item 55: "more orange"), an orange sun at .3 (' + String(d.bg).slice(0, 70) + ')');
  await p.evaluate(() => { try { i3dLiveStop(); } catch (e) {} renderAlTab(); }); await p.waitForTimeout(3500);
  const d2 = await read();
  ok(d2.thumbs.length && d2.thumbs.every(Boolean), 'Daylight: every tile picture is redrawn in the Daylight light (' + d2.thumbs.join(',') + ')');
  // the full viewer, opened in Daylight then switched back to Night
  await p.evaluate(() => i3dOpen('li', 21)); await p.waitForFunction(() => window._i3dView && _i3dView.env, null, { timeout: 30000 }).catch(() => {});
  const fv = await p.evaluate(() => _i3dView.env.userData.day);
  await p.evaluate(() => viToggleTheme()); await p.waitForTimeout(1500);
  const fn = await p.evaluate(() => ({ day: _i3dView.env.userData.day, fog: !!_i3dView.sc.fog }));
  ok(fv === true && fn.day === false && !fn.fog, 'the full viewer follows the switch both ways (Daylight ' + fv + ', then Night ' + JSON.stringify(fn) + ')');
  await p.evaluate(() => i3dClose()); await p.evaluate(() => { renderAlTab(); }); await p.waitForTimeout(1500);
  const n1 = await read();
  ok(n1.thumbs.length && n1.thumbs.every(x => !x), 'Night again: the tiles show their saved pictures (' + n1.thumbs.join(',') + ')');
  // the cash stage follows a switch too
  await p.evaluate(() => { showSubtab('assets', 'cash', document.querySelector('.subtab-btn[onclick*="cash"]')); document.getElementById('cashSceneCard').scrollIntoView({ block: 'center' }); });
  await p.waitForFunction(() => window.V3 && V3.cash && V3.cash.grid, null, { timeout: 60000 }).catch(() => {});
  const c0 = await p.evaluate(() => V3.cash && V3.cash._day); await p.evaluate(() => viToggleTheme()); await p.waitForTimeout(1200);
  const c1 = await p.evaluate(() => V3.cash && V3.cash._day);
  ok(c0 === false && c1 === true, 'the cash stage follows a switch (Night ' + c0 + ', Daylight ' + c1 + ')');
  ok(!errs.length, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e && e.stack || e); process.exit(1); });
