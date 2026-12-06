// v0.96 (owner, 29 Nov 2026): "The tap to turn 3D rotation orbit button doesn't work in the liabilities and wealth inventory. And when you
// expand the window, the viewport, it is blank." Then: "the viewport should automatically be orbiting around the item in slow motion with a
// rectangular pulse on the ground plane" and "This should be in the same style as the house builder viewport."
// For each item viewer (a car in Liabilities, a guitar in the Wealth inventory), at 1100 px with a mouse (Night) and 390 px touch (Daylight):
//   - the tile's "3D · tap to turn" pill is a button: a tap starts the 3D view turning, a second tap pauses it, aria-pressed follows
//   - expand draws the model at the expanded size (not one colour, model pixels present), orbiting slowly by default, with the ground pulse
//   - the orbit button pauses and resumes (aria-pressed); closing leaves a working tile
//   - the House Builder's stage tokens and camera pill (hb-brand .hud-bar / .hud-btn)
// A 3D file that is not on this device (it stays on the device it was added on): expand shows a photo or a library stand-in and says where the
// file is, inside the stage; a tap on the tile opens that view rather than doing nothing; nothing saved is changed.
// Reduced motion: no auto orbit and no pulse animation; the button still starts a turn on request.
// Run: node tests/test_v096_item3d_viewers.js
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright'); const routeThree = require('./three_route');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
function glb() {   // a red pyramid, 2 m wide (same as test_i3d_live)
  const pos = new Float32Array([0, 1, 0, -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]);
  const idx = new Uint16Array([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 1, 3, 2, 1, 4, 3]);
  const bin = Buffer.concat([Buffer.from(pos.buffer), Buffer.from(idx.buffer), Buffer.alloc((4 - (pos.byteLength + idx.byteLength) % 4) % 4)]);
  const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 0, 0, 1], metallicFactor: 0, roughnessFactor: 0.8 } }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pos.byteLength, target: 34962 }, { buffer: 0, byteOffset: pos.byteLength, byteLength: idx.byteLength, target: 34963 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 5, type: 'VEC3', min: [-1, 0, -1], max: [1, 1, 1] }, { bufferView: 1, componentType: 5123, count: idx.length, type: 'SCALAR' }] };
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const ch = (b, t) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(t, 4); return Buffer.concat([h, b]); };
  return Buffer.concat([head, ch(js, 0x4E4F534A), ch(bin, 0x004E4942)]);
}
const GLB = glb();
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const seed = theme => {
  localStorage.setItem('vi-theme', theme); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('vi_pioneer', JSON.stringify({ active: true, email: 't@t.com' }));
  if (!localStorage.getItem('pos_al1')) localStorage.setItem('pos_al1', JSON.stringify({ cashAccounts: [], otherAssets: [{ id: 11, name: 'Gibson Les Paul', value: 3000 }], liabilities: [{ id: 21, name: 'Honda Civic Type R', value: 4000, rate: 0, depRate: 10, runningCost: 80, addedDate: '2026-06-01T00:00:00Z' }] }));
};
const LIST = { li: '#liabilities-list', wi: '#other-assets-list' }, SUB = { li: 'liabilities', wi: 'other' };
// colour count and red (model) pixels in an element's screenshot
async function stats(p, sel) {
  const el = await p.$(sel); if (!el) return { colours: 0, red: 0, w: 0, h: 0 };
  const buf = await el.screenshot();
  return p.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, s = new Set(); let red = 0;
    for (let i = 0; i < d.length; i += 16) { s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); if (d[i] > 110 && d[i + 1] < 70 && d[i + 2] < 70) red++; }
    return { w: c.width, h: c.height, colours: s.size, red }; }, buf.toString('base64'));
}
const angle = (p, v) => p.evaluate(v => { const V = v === 'live' ? window._i3dLive && _i3dLive.view : window._i3dView; if (!V) return null; const c = V.cam.position, t = V.ctl.target; return Math.atan2(c.x - t.x, c.z - t.z); }, v);
const dAng = (a, b) => (a == null || b == null) ? 0 : Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
async function open(b, w, theme, opts) {
  opts = opts || {}; const mob = w < 700, errs = [];
  const ctx = await b.newContext(Object.assign({ viewport: { width: w, height: mob ? 844 : 900 }, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' }, mob ? { isMobile: true, hasTouch: true } : {}));
  await routeThree(ctx); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(seed, theme); await p.goto(require('./lib/vi').FILE_URL); await p.waitForTimeout(1800);
  await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
  await p.evaluate(() => { showTab('assets'); }); await p.waitForTimeout(300);
  for (const [k, id] of [['wi', 11], ['li', 21]]) {   // put a model on each item through the normal upload
    await p.evaluate(([k, id]) => i3dPick(k, id), [k, id]); await p.waitForTimeout(300);
    await p.setInputFiles('#i3d-modal input[type=file]', { name: 'm.glb', mimeType: 'model/gltf-binary', buffer: GLB });
    await p.waitForFunction(() => window._i3dView && _i3dView.ctl, null, { timeout: 20000 }).catch(() => {});
    await p.evaluate(() => i3dClose()); await p.waitForTimeout(300);
  }
  return { ctx, p, errs, mob };
}
const sub = (p, k) => p.evaluate(n => { showSubtab('assets', n, document.querySelector('.subtab-btn[onclick*="\'' + n + '\'"]')); }, SUB[k]).then(() => p.waitForTimeout(400));
async function tap(p, mob, sel) { const el = await p.$(sel); if (!el) return false; await el.scrollIntoViewIfNeeded(); const bx = await el.boundingBox(); if (!bx) return false;
  if (mob) await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); else await p.mouse.click(bx.x + bx.width / 2, bx.y + bx.height / 2); return true; }

(async () => {
  const b = await chromium.launch(); const allErrs = [];
  for (const [w, theme] of [[1100, 'dark'], [390, 'light']]) {
    const tag = w + (w < 700 ? ' touch ' : ' mouse ') + theme;
    const { ctx, p, errs, mob } = await open(b, w, theme);
    for (const k of ['li', 'wi']) {
      const L = LIST[k], T = tag + ' ' + (k === 'li' ? 'liability' : 'inventory') + ': ';
      try {
      await sub(p, k);
      // desktop: hovering a model tile starts its live view (owner, 31 Oct), so a mouse left over a tile after the page moves would start the orbit
      // before the tap; park the mouse and close any live view so the tap is what starts it (the test, not the app, had the race)
      if (!mob) { await p.mouse.move(1, 1); await p.evaluate(() => { if (window.i3dLiveStop) i3dLiveStop(); }); await p.waitForTimeout(150); }
      // the tap to turn pill
      const pill = await p.evaluate(L => { const e = document.querySelector(L + ' .i3d-badge'); return e ? { tag: e.tagName, pe: getComputedStyle(e).pointerEvents, pressed: e.getAttribute('aria-pressed') } : null; }, L);
      ok(pill && pill.tag === 'BUTTON' && pill.pe !== 'none' && pill.pressed === 'false', T + 'the "tap to turn" pill is a real button, not pressed yet ' + JSON.stringify(pill));
      await tap(p, mob, L + ' .i3d-badge');
      await p.waitForFunction(() => window._i3dLive && _i3dLive.view, null, { timeout: 10000 }).catch(() => {});
      await p.waitForTimeout(400);
      const a0 = await angle(p, 'live'); await p.waitForTimeout(1500); const a1 = await angle(p, 'live');
      const st1 = await p.evaluate(L => { const e = document.querySelector(L + ' .i3d-badge'); return { pressed: e && e.getAttribute('aria-pressed'), auto: !!(window._i3dLive && _i3dLive.view && _i3dLive.view.ctl.autoRotate), modal: !!document.getElementById('i3d-modal') }; }, L);
      ok(st1.pressed === 'true' && st1.auto && !st1.modal && dAng(a0, a1) > 0.05, T + 'tapping the pill turns the model in the tile (turned ' + dAng(a0, a1).toFixed(3) + ' rad in 1.5 s) ' + JSON.stringify(st1));
      const ls = await stats(p, L + ' .i3d-live'); ok(ls.colours > 20 && ls.red > 30, T + 'the tile\'s live view is drawn ' + JSON.stringify(ls));
      await tap(p, mob, L + ' .i3d-badge'); await p.waitForTimeout(300);
      const b0 = await angle(p, 'live'); await p.waitForTimeout(900); const b1 = await angle(p, 'live');
      const st2 = await p.evaluate(L => { const e = document.querySelector(L + ' .i3d-badge'); return { pressed: e && e.getAttribute('aria-pressed'), auto: !!(window._i3dLive && _i3dLive.view && _i3dLive.view.ctl.autoRotate) }; }, L);
      ok(st2.pressed === 'false' && !st2.auto && dAng(b0, b1) < 0.01, T + 'a second tap pauses it ' + JSON.stringify(st2));
      // expand
      await tap(p, mob, L + ' .inv-exp');
      await p.waitForFunction(() => window._i3dView && _i3dView.ctl, null, { timeout: 15000 }).catch(() => {});
      await p.waitForTimeout(900);
      const sz = await p.evaluate(() => { const st = document.getElementById('i3d-stage'), cv = st && st.querySelector('canvas.i3d-canvas'); return st && cv ? { sw: st.clientWidth, sh: st.clientHeight, cw: cv.clientWidth, ch: cv.clientHeight, bw: cv.width } : null; });
      ok(sz && sz.cw === sz.sw && sz.ch === sz.sh && sz.bw >= sz.sw, T + 'expand: the canvas fills the expanded stage ' + JSON.stringify(sz));
      const es = await stats(p, '#i3d-stage'); ok(es.colours > 20 && es.red > 80, T + 'expand: the stage is drawn, model present ' + JSON.stringify(es));
      const c0 = await angle(p, 'view'); await p.waitForTimeout(1500); const c1 = await angle(p, 'view');
      const ex = await p.evaluate(() => { const bt = document.getElementById('i3d-auto'); return { auto: _i3dView.ctl.autoRotate, pressed: bt && bt.getAttribute('aria-pressed'), active: bt && bt.classList.contains('orbit-active') }; });
      const per = 2 * Math.PI / Math.max(1e-6, dAng(c0, c1)) * 1.5;
      ok(ex.auto && ex.pressed === 'true' && ex.active && dAng(c0, c1) > 0.05 && per > 14 && per < 40, T + 'expand: it orbits slowly by default (one turn in about ' + per.toFixed(0) + ' s) ' + JSON.stringify(ex));
      const pulse = await p.evaluate(async () => { const r = _i3dView && _i3dView._ping; if (!r) return null; const s0 = [r.scale.x, r.material.opacity]; await new Promise(z => setTimeout(z, 700)); return { s0, s1: [r.scale.x, r.material.opacity], vis: r.visible, foot: !!(_i3dView._foot && _i3dView._foot.visible) }; });
      ok(pulse && pulse.vis && pulse.foot && (Math.abs(pulse.s1[0] - pulse.s0[0]) > 0.01 || Math.abs(pulse.s1[1] - pulse.s0[1]) > 0.01), T + 'expand: a rectangular pulse runs on the ground round the footprint ' + JSON.stringify(pulse));
      const look = await p.evaluate(() => { const st = document.getElementById('i3d-stage'), bar = st && st.querySelector('.hud-bar'), cs = st && getComputedStyle(st), btn = bar && bar.querySelector('.hud-btn'); return { bg: cs && cs.backgroundImage.slice(0, 40), bar: !!bar, btns: bar ? bar.querySelectorAll('.hud-btn').length : 0, bw: btn ? btn.getBoundingClientRect().width : 0, bpos: bar && getComputedStyle(bar).bottom }; });
      ok(/gradient/.test(look.bg) && look.bar && look.btns === 4 && Math.round(look.bw) === 44 && look.bpos === '12px', T + 'expand: the House Builder stage and camera pill ' + JSON.stringify(look));
      await tap(p, mob, '#i3d-auto'); await p.waitForTimeout(300);
      const d0 = await angle(p, 'view'); await p.waitForTimeout(800); const d1 = await angle(p, 'view');
      const ex2 = await p.evaluate(() => ({ auto: _i3dView.ctl.autoRotate, pressed: document.getElementById('i3d-auto').getAttribute('aria-pressed') }));
      ok(!ex2.auto && ex2.pressed === 'false' && dAng(d0, d1) < 0.01, T + 'expand: the orbit button pauses it ' + JSON.stringify(ex2));
      await tap(p, mob, '#i3d-auto'); await p.waitForTimeout(200);
      ok(await p.evaluate(() => _i3dView.ctl.autoRotate && document.getElementById('i3d-auto').getAttribute('aria-pressed') === 'true'), T + 'expand: and resumes it');
      // close: back to a working tile
      await tap(p, mob, '#i3d-modal .inv-x'); await p.waitForTimeout(500);
      ok(!(await p.$('#i3d-modal')) && !!(await p.$(L + ' img.i3d-thumb')), T + 'closing returns to the tile');
      await tap(p, mob, L + ' .i3d-badge');
      await p.waitForFunction(() => window._i3dLive && _i3dLive.view, null, { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(700);
      const ls2 = await stats(p, L + ' .i3d-live'); ok(ls2.colours > 20 && ls2.red > 30, T + 'after closing, the tile turns and draws again ' + JSON.stringify(ls2));
      await p.evaluate(() => i3dLiveStop());
      } catch (e) { ok(false, T + 'ran to the end (' + e.message.split('\n')[0] + ')'); await p.evaluate(() => { i3dClose(); i3dLiveStop(); }).catch(() => {}); }
    }
    // the 3D file is on another device: the record is not in this browser's storage
    await p.evaluate(async () => { for (const k of ['m:li:21', 'm:wi:11']) await invTx('readwrite', s => s.delete(k)); _i3dKeep.length = 0; });
    await p.evaluate(ph => { i3dItem('wi', 11).image = ph; saveAL(); renderAlTab(); }, PHOTO);
    const saved0 = await p.evaluate(() => JSON.stringify(alState.liabilities.map(l => l.model)) + JSON.stringify(alState.otherAssets.map(a => a.model)));
    await sub(p, 'li');
    await tap(p, mob, '#liabilities-list .i3d-badge');
    await p.waitForFunction(() => document.getElementById('i3d-modal'), null, { timeout: 8000 }).catch(() => {});
    ok(!!(await p.$('#i3d-modal')), tag + ' file elsewhere: a tap on the liability pill opens the viewer rather than doing nothing');
    await p.evaluate(() => i3dClose());
    await tap(p, mob, '#liabilities-list .inv-exp');
    await p.waitForFunction(() => window._i3dView && _i3dView.ctl, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(900);
    const m1 = await p.evaluate(() => { const st = document.getElementById('i3d-stage'), n = st && st.querySelector('.i3d-cap'), msg = document.getElementById('i3d-msg'); const r = n && n.getBoundingClientRect(), s = st && st.getBoundingClientRect();
      return { note: n ? n.textContent : '', inside: !!(r && s && r.top >= s.top - 1 && r.bottom <= s.bottom + 1 && r.height > 0), red: !!(msg && msg.classList.contains('bad')), canvas: !!(st && st.querySelector('canvas.i3d-canvas')), standin: !!(window._i3dView && _i3dView.standin) }; });
    ok(m1.canvas && m1.standin && /on the device you added it on/.test(m1.note) && /stand-in/i.test(m1.note) && m1.inside && !m1.red, tag + ' file elsewhere: the car shows a library stand-in and says where the file is, inside the stage ' + JSON.stringify(m1));
    const ms = await stats(p, '#i3d-stage'); ok(ms.colours > 20, tag + ' file elsewhere: the stage is not blank ' + JSON.stringify(ms));
    await p.evaluate(() => i3dClose()); await sub(p, 'wi');
    await tap(p, mob, '#other-assets-list .inv-exp');
    await p.waitForFunction(() => document.querySelector('#i3d-stage img.inv-prev, #i3d-stage canvas.i3d-canvas'), null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(500);
    const m2 = await p.evaluate(() => { const st = document.getElementById('i3d-stage'), im = st && st.querySelector('img.inv-prev'), n = st && st.querySelector('.i3d-cap'); return { img: !!im, note: n ? n.textContent : '' }; });
    ok(m2.img && /on the device you added it on/.test(m2.note), tag + ' file elsewhere: the guitar shows its photo and the note ' + JSON.stringify(m2));
    await p.evaluate(() => i3dClose());
    const saved1 = await p.evaluate(() => JSON.stringify(alState.liabilities.map(l => l.model)) + JSON.stringify(alState.otherAssets.map(a => a.model)));
    const rec = await p.evaluate(() => Promise.all([i3dGetRec('li', 21), i3dGetRec('wi', 11)]).then(r => r.map(x => !!x)));
    ok(saved0 === saved1 && !rec[0] && !rec[1], tag + ' file elsewhere: nothing saved is changed (the item keeps its model record; no stand-in is stored)');
    allErrs.push(...errs.map(e => tag + ': ' + e)); await ctx.close();
  }
  // reduced motion: no auto orbit, no pulse animation; the button still starts a turn on request
  {
    const { ctx, p, errs, mob } = await open(b, 1100, 'dark', { reduced: true });
    await sub(p, 'li'); await tap(p, mob, '#liabilities-list .inv-exp');
    await p.waitForFunction(() => window._i3dView && _i3dView.ctl, null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(600);
    const a0 = await angle(p, 'view'); await p.waitForTimeout(1200); const a1 = await angle(p, 'view');
    const r = await p.evaluate(async () => { const g = _i3dView._ping, s0 = g ? [g.scale.x, g.material.opacity, g.visible] : null; await new Promise(z => setTimeout(z, 700)); const s1 = g ? [g.scale.x, g.material.opacity, g.visible] : null;
      return { auto: _i3dView.ctl.autoRotate, pressed: document.getElementById('i3d-auto').getAttribute('aria-pressed'), s0, s1, foot: !!(_i3dView._foot && _i3dView._foot.visible), title: document.getElementById('i3d-auto').title }; });
    ok(!r.auto && r.pressed === 'false' && dAng(a0, a1) < 0.01, 'reduced motion: no auto orbit ' + JSON.stringify(r));
    ok(r.foot && (!r.s0 || !r.s0[2] || (r.s0[0] === r.s1[0] && r.s0[1] === r.s1[1])), 'reduced motion: no pulse animation, the footprint outline stays still');
    await p.click('#i3d-auto'); await p.waitForTimeout(300); const c0 = await angle(p, 'view'); await p.waitForTimeout(900); const c1 = await angle(p, 'view');
    ok(dAng(c0, c1) > 0.02 && await p.evaluate(() => document.getElementById('i3d-auto').getAttribute('aria-pressed') === 'true'), 'reduced motion: the orbit button still starts a turn on request');
    await p.evaluate(() => i3dClose()); await sub(p, 'wi');
    await tap(p, mob, '#other-assets-list .i3d-badge'); await p.waitForFunction(() => window._i3dLive && _i3dLive.view, null, { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!(window._i3dLive && _i3dLive.view && _i3dLive.view.ctl.autoRotate) && document.querySelector('#other-assets-list .i3d-badge').getAttribute('aria-pressed') === 'true'), 'reduced motion: the tile pill starts a turn when asked');
    // off screen and hidden tab: no frames drawn
    const idle = await p.evaluate(async () => { const V = _i3dLive.view; V._off = true; await new Promise(z => setTimeout(z, 300)); const n0 = V._frames || 0; await new Promise(z => setTimeout(z, 600)); const n1 = V._frames || 0; V._off = false; V.kick(); return { n0, n1 }; });
    ok(idle.n1 === idle.n0, 'off screen: the viewer draws nothing ' + JSON.stringify(idle));
    allErrs.push(...errs.map(e => 'reduced: ' + e)); await ctx.close();
  }
  await b.close();
  ok(allErrs.length === 0, 'no page errors ' + allErrs.join(' | '));
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
