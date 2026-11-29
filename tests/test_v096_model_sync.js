// v0.96 model sync (owner, 29 Nov 2026: "If a user uploads a 3d model it needs to be accessible on all logins and devices"; "25 MB per model", bigger
// files stay on that device with a note). Migration 021 (tests/test_021.mjs) makes the private "models" bucket; this is the app side, with a stand-in
// supabase-js whose storage keeps the files in this test process (so one "device" uploads and another downloads), and no real Supabase at all.
//   1  device A, signed in: add a model -> one upload, to <account id>/wi-11/<SHA-256>.glb (own folder, upsert, model/gltf-binary); the item's metadata
//      gains cloud {p, h, n} and that metadata goes to the cloud copy (vault_data pos_al1) as today
//   2  device B, signed in, has the metadata but not the file -> the shared loader downloads that path, checks the SHA-256, keeps it on the device and draws
//      it (red model pixels in the stage); B uploads nothing
//   3  remove the model on B -> remove called with that path; the file is gone from the account
//   4  a 26 MB file -> no upload, the item says {big}, the viewer says "This model is over 25 MB, so it stays on this device."; on another device: no download,
//      and the note says it stays on the device it was added on
//   5  signed out: adding a model sends nothing to storage; on the next signed-in open the local file uploads once (in the background); the open after that
//      uploads nothing
//   6  a download that fails (offline or refused): retried, then a photo or stand-in with a note that says why; nothing saved changes, no red error
//   7  supabase-js stalled: the same download goes straight to the Storage API (bucket path, the user's own token), and draws
//   9  replacing the model removes the old copy before the new one goes up; Reset financial data removes the copies (after its reload too)
//   8  the sample (demo) never uploads; no request leaves the page for Supabase except the one routed stand-in in 7; no page errors
// Hand-worked (1): the test GLB is a red pyramid; its SHA-256 is computed here with node:crypto and must equal model.cloud.h and the path's file name.
// Run: node tests/test_v096_model_sync.js
const vi = require('./lib/vi');
const { chromium } = require('playwright'); const routeThree = require('./three_route'); const crypto = require('crypto');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const UID = '22222222-2222-4222-8222-222222222222';
function glb(pad) {   // a red pyramid, 2 m wide (as test_v096_item3d_viewers); pad: extra zero bytes in the binary chunk, to make a big file
  const pos = new Float32Array([0, 1, 0, -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]);
  const idx = new Uint16Array([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 1, 3, 2, 1, 4, 3]);
  let bin = Buffer.concat([Buffer.from(pos.buffer), Buffer.from(idx.buffer)]); bin = Buffer.concat([bin, Buffer.alloc((4 - bin.length % 4) % 4 + (pad || 0))]);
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
const GLB = glb(), SHA = crypto.createHash('sha256').update(GLB).digest('hex');
const BIG = glb(26 * 1048576);   // just over 26 MB
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const SERVER = new Map();   // the "models" bucket: 'models/<path>' -> Buffer
const PROFILE = { is_pioneer: true, is_founder: false, plan: 'yearly', paid_until: new Date(Date.now() + 300 * 864e5).toISOString(), is_beta: true, stripe_synced_at: new Date().toISOString(), tier: 'pioneer', billing: 'year', pro_kept: false };
// the stand-in supabase-js (signed in when localStorage __signed is '1'), with storage calls recorded in window.__st and the files kept by the test process
const MOCK = `
  window.__st = { up: [], down: [], rm: [], seq: [] }; window.__rows = [];
  const signed = () => localStorage.getItem('__signed') === '1';
  const sess = () => signed() ? { user: { id: '${UID}', email: 't@t.com', created_at: new Date().toISOString() }, access_token: 'tok-${UID}' } : null;
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const qb = (t) => { const q = { cols: '', select(c) { this.cols = c || ''; return this; }, eq() { return this; }, limit() { return this; }, order() { return this; }, single() { return this; }, maybeSingle() { return this; },
    upsert(rows) { window.__rows.push(...[].concat(rows)); return Promise.resolve({ error: null }); }, delete() { return this; },
    then(res, rej) { return Promise.resolve(t === 'profiles' ? { data: ${JSON.stringify(PROFILE)}, error: null } : { data: [], error: null }).then(res, rej); } }; return q; };
  const storage = { from: (bk) => ({
    upload: async (path, body, opts) => { const u8 = new Uint8Array(body instanceof Blob ? await body.arrayBuffer() : body); window.__st.up.push({ bk, path, opts, n: u8.length, type: body && body.type }); window.__st.seq.push('up:' + path);
      if (!signed()) return { data: null, error: { message: 'new row violates row-level security policy' } };
      await window.__srv('put', bk + '/' + path, b64(u8)); return { data: { path }, error: null }; },
    download: async (path) => { window.__st.down.push({ bk, path }); if (localStorage.getItem('__failDown') === '1') return { data: null, error: { message: 'Failed to fetch' } };
      const s = await window.__srv('get', bk + '/' + path); if (s == null) return { data: null, error: { message: 'Object not found', statusCode: '404' } };
      return { data: new Blob([unb64(s)]), error: null }; },
    remove: async (paths) => { window.__st.rm.push({ bk, paths }); window.__st.seq.push('rm:' + paths.join(',')); for (const p of paths) await window.__srv('del', bk + '/' + p); return { data: [], error: null }; } }) };
  Object.defineProperty(window, 'supabase', { configurable: true, get() { return { createClient: () => ({
    auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), getSession: async () => ({ data: { session: sess() } }), signOut: async () => ({}),
      refreshSession: async () => ({ data: { session: sess() } }), getUser: async () => ({ data: { user: sess() && sess().user } }) },
    functions: { invoke: async () => ({ data: null, error: { message: 'n/a' } }) }, rpc: async () => ({ data: [], error: null }), from: qb, storage }) }; }, set() {} });`;
const seed = (o) => {
  if (localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1');
  localStorage.setItem('vi-theme', o.theme || 'dark'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1'); localStorage.setItem('vi_tour_done', 'done');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_last_email', 't@t.com');
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', goal: '2', logins: 3 }));
  localStorage.setItem('vi_pioneer', JSON.stringify({ active: true, email: 't@t.com' }));
  localStorage.setItem('__signed', o.signed ? '1' : '0'); if (o.failDown) localStorage.setItem('__failDown', '1');
  if (o.token) localStorage.setItem('sb-legpubblzgknxdtvsant-auth-token', JSON.stringify({ access_token: o.token, refresh_token: 'r', user: { id: o.uid, email: 't@t.com' } }));
  localStorage.setItem('pos_al1', o.al || JSON.stringify({ cashAccounts: [], otherAssets: [{ id: 11, name: 'Gibson Les Paul', value: 3000 }], liabilities: [{ id: 21, name: 'Honda Civic Type R', value: 4000, rate: 0, depRate: 10, remaining: 0 }] }));
};
async function stats(p, sel) {   // colour count and red (model) pixels in an element's screenshot
  const el = await p.$(sel); if (!el) return { colours: 0, red: 0 };
  const buf = await el.screenshot();
  return p.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, s = new Set(); let red = 0;
    for (let i = 0; i < d.length; i += 16) { s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); if (d[i] > 110 && d[i + 1] < 70 && d[i + 2] < 70) red++; }
    return { colours: s.size, red }; }, buf.toString('base64'));
}
const reqs = [], errs = [];
async function device(b, o) {
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } });
  await ctx.exposeFunction('__srv', (op, key, b64) => { if (op === 'put') { SERVER.set(key, Buffer.from(b64, 'base64')); return true; } if (op === 'get') { const v = SERVER.get(key); return v ? v.toString('base64') : null; } if (op === 'del') { SERVER.delete(key); return true; } return null; });
  await routeThree(ctx);
  await ctx.route(/supabase\.co/, (r) => {   // only case 7 is allowed through, to its own stand-in of the Storage API; anything else to Supabase is refused
    const u = new URL(r.request().url()), m = /^\/storage\/v1\/object\/authenticated\/models\/(.+)$/.exec(u.pathname);
    if (o.rest && m && r.request().method() === 'GET' && r.request().headers().authorization === 'Bearer ' + o.token) { const v = SERVER.get('models/' + m[1]); return v ? r.fulfill({ status: 200, body: v, contentType: 'model/gltf-binary' }) : r.fulfill({ status: 400, body: '{"error":"not_found","message":"Object not found"}' }); }
    return r.abort();
  });
  ctx.on('request', (q) => reqs.push({ tag: o.tag, url: q.url() }));
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(o.tag + ': ' + e.message));
  await p.addInitScript(MOCK); await p.addInitScript(seed, o);
  await p.goto(vi.FILE_URL); await p.waitForTimeout(1500);
  await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#plan-wall{display:none!important}' });
  if (o.stall) await p.evaluate(() => { _sjsStalled = true; });
  await p.evaluate(() => { showTab('assets'); }); await p.waitForTimeout(300);
  return { ctx, p };
}
const st = (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.__st)));
const model = (p, k, id) => p.evaluate(([k, id]) => { const it = i3dItem(k, id); return it && it.model ? JSON.parse(JSON.stringify(it.model)) : null; }, [k, id]);
async function add(p, k, id, buf) {
  await p.evaluate(([k, id]) => i3dPick(k, id), [k, id]); await p.waitForTimeout(300);
  await p.setInputFiles('#i3d-modal input[type=file]', { name: 'm.glb', mimeType: 'model/gltf-binary', buffer: buf });
  await p.waitForFunction(() => window._i3dView && _i3dView.ctl, null, { timeout: 30000 }).catch(() => {});
}
async function view(p, k, id) {
  await p.evaluate(([k, id]) => i3dOpen(k, id), [k, id]);
  await p.waitForFunction(() => document.querySelector('#i3d-stage canvas.i3d-canvas, #i3d-stage img.inv-prev, #i3d-stage .i3d-cap'), null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(900);
  return p.evaluate(() => { const s = document.getElementById('i3d-stage'), c = s && s.querySelector('.i3d-cap'), m = document.getElementById('i3d-msg');
    return { canvas: !!(s && s.querySelector('canvas.i3d-canvas')), img: !!(s && s.querySelector('img.inv-prev')), standin: !!(window._i3dView && _i3dView.standin), note: c ? c.textContent : '', bad: !!(m && m.classList.contains('bad')), msg: m ? m.textContent : '' }; });
}
const until = (p, fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms || 15000 }).then(() => true, () => false);

(async () => {
  const b = await chromium.launch();
  // ── 1 device A adds a model
  const A = await device(b, { tag: 'A', signed: true });
  await add(A.p, 'wi', 11, GLB);
  await until(A.p, () => { const it = i3dItem('wi', 11); return it && it.model && it.model.cloud && it.model.cloud.p; });
  let s = await st(A.p), m = await model(A.p, 'wi', 11);
  const PATH = `${UID}/wi-11/${SHA}.glb`;
  ok(s.up.length === 1 && s.up[0].bk === 'models' && s.up[0].path === PATH, '1 adding a model uploads it once, to the account\'s own folder: ' + JSON.stringify(s.up.map(u => u.bk + '/' + u.path)));
  ok(s.up[0] && s.up[0].opts && s.up[0].opts.upsert === true && s.up[0].opts.contentType === 'model/gltf-binary' && s.up[0].n === GLB.length, '1 upsert, model/gltf-binary, the whole file ' + JSON.stringify(s.up[0] && s.up[0].opts));
  ok(SERVER.has('models/' + PATH) && SERVER.get('models/' + PATH).equals(GLB), '1 the account now holds exactly the file');
  ok(m && m.cloud && m.cloud.p === PATH && m.cloud.h === SHA && m.cloud.n === GLB.length && m.src === 'file' && !!m.thumb, '1 the item\'s metadata records the path, SHA-256 and size ' + JSON.stringify(m && m.cloud));
  await until(A.p, () => window.__rows.some(r => r.key === 'pos_al1' && JSON.stringify(r.value).indexOf('"cloud"') > -1), null, 12000);
  const synced = await A.p.evaluate(() => { const r = window.__rows.filter(r => r.key === 'pos_al1').pop(); const v = r && (typeof r.value === 'string' ? JSON.parse(r.value) : r.value); const it = v && v.otherAssets.find(x => x.id === 11); return it && it.model && it.model.cloud; });
  ok(synced && synced.p === PATH && synced.h === SHA, '1 the metadata with the path goes to the cloud copy (vault_data pos_al1), as today ' + JSON.stringify(synced));
  ok(await A.p.evaluate(() => { localStorage.setItem('vi_demo_mode', 'true'); const r = i3dCloudOn(); localStorage.removeItem('vi_demo_mode'); return r === false && i3dCloudOn() === true; }), '8 the sample (demo) is never "on" for uploads');
  const AL = await A.p.evaluate(() => localStorage.getItem('pos_al1'));
  await A.p.evaluate(() => i3dClose());

  // ── 2 device B: metadata only
  const B = await device(b, { tag: 'B', signed: true, al: AL });
  ok(!(await B.p.evaluate(() => i3dGetRec('wi', 11))), '2 device B starts without the file');
  let v = await view(B.p, 'wi', 11); s = await st(B.p);
  ok(s.down.length === 1 && s.down[0].bk === 'models' && s.down[0].path === PATH, '2 opening it downloads the own-folder path ' + JSON.stringify(s.down));
  const bs = await stats(B.p, '#i3d-stage');
  ok(v.canvas && !v.standin && !v.img && bs.red > 80 && bs.colours > 20, '2 and draws the model (not a stand-in, not blank) ' + JSON.stringify(Object.assign({}, v, bs)));
  const rb = await B.p.evaluate(() => i3dGetRec('wi', 11).then(r => r && { n: r.buf.byteLength, h: r.h, fmt: r.fmt }));
  ok(rb && rb.n === GLB.length && rb.h === SHA && rb.fmt === 'glb', '2 the file is kept on device B now ' + JSON.stringify(rb));
  await B.p.evaluate(() => i3dClose()); await B.p.waitForTimeout(300);
  v = await view(B.p, 'wi', 11); s = await st(B.p);
  ok(s.down.length === 1 && v.canvas, '2 a second open reads it from the device (no second download)');
  await B.p.evaluate(() => i3dClose()); await B.p.waitForTimeout(5500); s = await st(B.p);
  ok(s.up.length === 0, '2 device B uploads nothing (the account has the file already) ' + s.up.length);

  // ── 3 remove on B
  await B.p.evaluate(() => i3dRemove('wi', 11)); await until(B.p, () => window.__st.rm.length > 0);
  s = await st(B.p);
  ok(s.rm.length === 1 && s.rm[0].bk === 'models' && JSON.stringify(s.rm[0].paths) === JSON.stringify([PATH]) && !SERVER.has('models/' + PATH), '3 removing the model deletes the account\'s copy ' + JSON.stringify(s.rm));
  ok(!(await model(B.p, 'wi', 11)) && !(await B.p.evaluate(() => i3dGetRec('wi', 11))), '3 the item no longer has a model on B');
  await B.ctx.close();

  // ── 4 a 26 MB file
  await add(A.p, 'li', 21, BIG); await A.p.waitForTimeout(2500);
  s = await st(A.p); m = await model(A.p, 'li', 21);
  ok(s.up.length === 1, '4 a 26 MB file is not uploaded (still the one upload from step 1) ' + s.up.length);
  ok(m && m.cloud && m.cloud.big === 1 && m.cloud.n === BIG.length && !m.cloud.p, '4 the item says it is too big to copy ' + JSON.stringify(m && m.cloud));
  const bigNote = await A.p.evaluate(() => { const c = document.querySelector('#i3d-stage .i3d-cap'); return c ? c.textContent : ''; });
  ok(bigNote === 'This model is over 25 MB, so it stays on this device.' && await A.p.evaluate(() => !!document.querySelector('#i3d-stage canvas.i3d-canvas')), '4 the viewer draws it and says so: "' + bigNote + '"');
  const AL2 = await A.p.evaluate(() => localStorage.getItem('pos_al1'));
  await A.p.evaluate(() => i3dClose()); await A.ctx.close();
  const B2 = await device(b, { tag: 'B2', signed: true, al: AL2 });
  await B2.p.evaluate(() => { showSubtab('assets', 'liabilities', document.querySelector('.subtab-btn[onclick*="\'liabilities\'"]')); });
  v = await view(B2.p, 'li', 21); s = await st(B2.p);
  ok(s.down.length === 0 && /over 25 MB, so it stays on the device you added it on/.test(v.note) && !v.bad, '4 on another device: no download, and the note says why ' + JSON.stringify(v));
  await B2.ctx.close();

  // ── 5 signed out, then the next signed-in open
  const C = await device(b, { tag: 'C', signed: false });
  await add(C.p, 'wi', 11, GLB); await C.p.waitForTimeout(2000);
  s = await st(C.p); m = await model(C.p, 'wi', 11);
  ok(s.up.length + s.down.length + s.rm.length === 0 && m && !m.cloud, '5 signed out: adding a model sends nothing to storage ' + JSON.stringify(s));
  await C.p.evaluate(() => { i3dClose(); localStorage.setItem('__signed', '1'); });
  await C.p.reload(); await C.p.waitForTimeout(1200);
  const up5 = await until(C.p, () => window.__st.up.length > 0 && i3dItem('wi', 11).model.cloud, null, 20000);
  s = await st(C.p); m = await model(C.p, 'wi', 11);
  ok(up5 && s.up.length === 1 && s.up[0].path === PATH && m.cloud && m.cloud.p === PATH, '5 the next signed-in open uploads the local file once, in the background ' + JSON.stringify(s.up.map(u => u.path)));
  await C.p.reload(); await C.p.waitForTimeout(8000); s = await st(C.p);
  ok(s.up.length === 0 && SERVER.has('models/' + PATH), '5 the open after that uploads nothing ' + s.up.length);
  const AL3 = await C.p.evaluate(() => localStorage.getItem('pos_al1'));
  await C.ctx.close();

  // ── 6 a download that fails
  const al6 = JSON.parse(AL3); al6.otherAssets[0].image = PHOTO;
  const D = await device(b, { tag: 'D', signed: true, al: JSON.stringify(al6), failDown: true });
  const before = await D.p.evaluate(() => localStorage.getItem('pos_al1'));
  v = await view(D.p, 'wi', 11); s = await st(D.p);
  ok(s.down.length === 3, '6 a failed download is tried three times (back-off) ' + s.down.length);
  ok(v.img && /Could not fetch your 3D file from your account/.test(v.note) && !v.bad, '6 then the item\'s photo shows with a note that says why ' + JSON.stringify(v));
  ok((await D.p.evaluate(() => localStorage.getItem('pos_al1'))) === before && !(await D.p.evaluate(() => i3dGetRec('wi', 11))), '6 nothing saved changes');
  await D.p.evaluate(() => i3dClose());
  await D.p.evaluate(() => { localStorage.setItem('__signed', '0'); _supaUser = null; delete _i3dWhy['wi:11']; });
  v = await view(D.p, 'wi', 11); s = await st(D.p);
  ok(s.down.length === 3 && /Sign in to see it here/.test(v.note), '6 signed out: no download, and the note says to sign in ' + JSON.stringify(v));
  await D.ctx.close();

  // ── 7 supabase-js stalled: straight to the Storage API
  const E = await device(b, { tag: 'E', signed: true, al: AL3, stall: true, rest: true, token: 'tok-rest', uid: UID });
  v = await view(E.p, 'wi', 11); s = await st(E.p);
  const rest = reqs.filter(r => r.tag === 'E' && /supabase\.co\/storage\/v1\//.test(r.url)).map(r => r.url);
  const es = await stats(E.p, '#i3d-stage');
  ok(s.down.length === 0 && rest.length === 1 && rest[0].endsWith('/storage/v1/object/authenticated/models/' + PATH) && v.canvas && !v.standin && es.red > 80, '7 with supabase-js stalled the Storage API is asked directly, and the model draws ' + JSON.stringify({ rest, v, es }));
  await E.ctx.close();

  // ── 9 replace, then reset
  const GLB2 = glb(8), SHA2 = crypto.createHash('sha256').update(GLB2).digest('hex'), PATH2 = `${UID}/wi-11/${SHA2}.glb`;
  const F = await device(b, { tag: 'F', signed: true, al: AL3 }); F.p.on('dialog', (d) => d.accept());
  ok(SERVER.has('models/' + PATH), '9 the account has the first file');
  await add(F.p, 'wi', 11, GLB2); await until(F.p, () => window.__st.up.length > 0 && i3dItem('wi', 11).model.cloud);
  s = await st(F.p); m = await model(F.p, 'wi', 11);
  ok(JSON.stringify(s.seq) === JSON.stringify(['rm:' + PATH, 'up:' + PATH2]) && !SERVER.has('models/' + PATH) && SERVER.has('models/' + PATH2) && m.cloud.p === PATH2, '9 replacing the model: the old copy goes, then the new one goes up ' + JSON.stringify(s.seq));
  await F.p.evaluate(() => i3dClose());
  await F.p.evaluate(() => resetVaultData()); await F.p.waitForTimeout(2500);
  await F.p.waitForLoadState('load').catch(() => {}); await F.p.waitForTimeout(6000);
  ok(!SERVER.has('models/' + PATH2) && [...SERVER.keys()].filter(k => k.indexOf('models/' + UID + '/wi-11/') === 0).length === 0, '9 Reset financial data removes the items\' copies from the account ' + JSON.stringify([...SERVER.keys()]));
  ok(!(await F.p.evaluate(() => localStorage.getItem('vi_i3d_gone'))), '9 …and nothing is left noted for deletion');
  await F.ctx.close();

  // ── 8 hosts and errors
  const supa = reqs.filter(r => /\.supabase\.co$/.test((() => { try { return new URL(r.url).host; } catch (e) { return ''; } })()) && !(r.tag === 'E' && /\/storage\/v1\/object\/authenticated\/models\//.test(r.url)));
  ok(supa.length === 0, '8 no other request leaves the page for Supabase (storage goes through the stand-in) ' + supa.map(r => r.tag + ' ' + r.url).slice(0, 5).join(' '));
  const hosts = [...new Set(reqs.map(r => { try { return new URL(r.url).host; } catch (e) { return r.url.slice(0, 20); } }))];
  const ORIGIN = new URL(await vi.serve()).host;
  // the hosts the app already calls when it opens, before and without model sync (fonts, the currency rates; three.js is served from tests/vendor): model sync adds none
  const BOOT = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com', 'open.er-api.com'];
  const other = hosts.filter(h => h !== ORIGIN && BOOT.indexOf(h) < 0 && h !== 'legpubblzgknxdtvsant.supabase.co' && h !== '');
  ok(other.length === 0, '8 no request to any host but this app, the hosts it already calls when it opens, and the stand-in Supabase ' + JSON.stringify(hosts));
  ok(!reqs.some(r => r.url.indexOf(UID + '/') > -1 && !(r.tag === 'E')), '8 no storage path is ever on the network outside the stand-in');
  ok(errs.length === 0, '8 no page errors ' + errs.join(' | '));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
