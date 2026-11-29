// Model crunch (29 Nov 2026): an uploaded 3D file over 25 MB is reduced on the device (fewer triangles, smaller textures) and saved
// as a .glb of 25 MB or less instead of being refused; the viewer says it was reduced; a file under the cap is saved byte for byte;
// a file over 150 MB is refused; no new host is called. Run: node tests/test_i3d_upload_crunch.js
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const CAP = 25e6;
const pad4 = n => (4 - n % 4) % 4;
function pngNoise(w) {   // an RGB noise PNG, stored (not compressed), so it weighs what it looks like
  const raw = Buffer.alloc((w * 3 + 1) * w); let s = 12345;
  for (let y = 0; y < w; y++) { const o = y * (w * 3 + 1); raw[o] = 0; for (let x = 1; x <= w * 3; x++) { s = (s * 1103515245 + 12345) & 0x7fffffff; raw[o + x] = s >> 16 & 255; } }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const h = Buffer.alloc(8); h.writeUInt32BE(d.length, 0); h.write(t, 4); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([h.slice(4), d])), 0); return Buffer.concat([h, d, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(w, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 0 })), chunk('IEND', Buffer.alloc(0))]);
}
function glb(n, tex) {   // an n x n wavy sheet (2 n n triangles) with UVs, and a texture when asked
  const v = n + 1, pos = new Float32Array(v * v * 3), nor = new Float32Array(v * v * 3), uv = new Float32Array(v * v * 2), idx = new Uint32Array(n * n * 6);
  for (let y = 0, i = 0; y < v; y++) for (let x = 0; x < v; x++, i++) { pos[i * 3] = x / n * 4 - 2; pos[i * 3 + 1] = Math.sin(x / n * 9) * Math.cos(y / n * 7) * 0.4; pos[i * 3 + 2] = y / n * 4 - 2; nor[i * 3 + 1] = 1; uv[i * 2] = x / n; uv[i * 2 + 1] = y / n; }
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = y * v + x; idx[k++] = a; idx[k++] = a + v; idx[k++] = a + 1; idx[k++] = a + 1; idx[k++] = a + v; idx[k++] = a + v + 1; }
  const parts = [Buffer.from(pos.buffer), Buffer.from(nor.buffer), Buffer.from(uv.buffer), Buffer.from(idx.buffer)]; if (tex) parts.push(tex);
  const offs = []; let o = 0; const bin = Buffer.concat(parts.map(b => { offs.push(o); const p = Buffer.concat([b, Buffer.alloc(pad4(b.length))]); o += p.length; return p; }));
  const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: Object.assign({ metallicFactor: 0, roughnessFactor: 0.8 }, tex ? { baseColorTexture: { index: 0 } } : { baseColorFactor: [0.2, 0.6, 0.9, 1] }) }],
    buffers: [{ byteLength: bin.length }], bufferViews: parts.map((b, i) => ({ buffer: 0, byteOffset: offs[i], byteLength: b.length })),
    accessors: [{ bufferView: 0, componentType: 5126, count: v * v, type: 'VEC3', min: [-2, -0.4, -2], max: [2, 0.4, 2] }, { bufferView: 1, componentType: 5126, count: v * v, type: 'VEC3' }, { bufferView: 2, componentType: 5126, count: v * v, type: 'VEC2' }, { bufferView: 3, componentType: 5125, count: idx.length, type: 'SCALAR' }] };
  if (tex) { json.textures = [{ source: 0, sampler: 0 }]; json.samplers = [{}]; json.images = [{ bufferView: 4, mimeType: 'image/png' }]; }
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc(pad4(js.length), 0x20)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const ch = (b, t) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(t, 4); return Buffer.concat([h, b]); };
  return Buffer.concat([head, ch(js, 0x4E4F534A), ch(bin, 0x004E4942)]);
}
const BIG = glb(560, pngNoise(2048)), SMALL = glb(8, null);   // about 30 MB (627,200 triangles and a 12 MB texture), and a few kilobytes
const seed = () => {
  localStorage.setItem('vi-theme', 'dark'); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('vi_pioneer', JSON.stringify({ active: true, email: 't@t.com' }));
  localStorage.setItem('pos_al1', JSON.stringify({ cashAccounts: [], otherAssets: [{ id: 11, name: 'Big scan', value: 100 }, { id: 12, name: 'Small model', value: 50 }], liabilities: [] }));
};
const ROOT = path.join(__dirname, '..'), INDEX = process.env.VI_INDEX || path.join(ROOT, 'index.html');
const srv = http.createServer((q, r) => { const f = q.url.split('?')[0] === '/index.html' ? INDEX : path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': /\.html$/.test(f) ? 'text/html; charset=utf-8' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const stored = (p, key) => p.evaluate(k => invTx('readonly', s => s.get(k)).then(v => v && v.glb ? { n: v.glb.byteLength, fmt: v.fmt, magic: new DataView(v.glb).getUint32(0, true) } : null), key);
(async () => {
  ok(BIG.length > CAP && BIG.length < 50e6, 'the test file is over 25 MB (' + (BIG.length / 1e6).toFixed(1) + ' MB)');
  await new Promise(res => srv.listen(0, '127.0.0.1', res));
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, serviceWorkers: 'block' }); await routeThree(ctx);
  const urls = []; ctx.on('request', r => urls.push(r.url()));
  const errs = []; const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(seed); await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html');
  await p.waitForFunction(() => typeof showTab === 'function' && typeof i3dPick === 'function' && window.alState && typeof renderAlTab === 'function', null, { timeout: 15000 });
  await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
  await p.evaluate(() => { showTab('assets'); renderAlTab(); }); await p.waitForTimeout(300);
  // a file over 25 MB: reduced and saved, not refused
  await p.evaluate(() => i3dPick('wi', 11)); await p.waitForSelector('#i3d-modal input[type=file]', { state: 'attached', timeout: 8000 });
  await p.setInputFiles('#i3d-modal input[type=file]', { name: 'big scan.glb', mimeType: 'model/gltf-binary', buffer: BIG });
  await p.waitForFunction(() => { const x = i3dItem('wi', 11); const m = document.getElementById('i3d-msg'); return !!(x && x.model) || !!(m && /bad/.test(m.className)); }, null, { timeout: 180000 }).catch(() => {});
  const msg = await p.evaluate(() => (document.getElementById('i3d-msg') || {}).textContent || '');
  ok(!/Try a smaller file/.test(msg), 'a file over 25 MB is not turned away for its size (' + msg + ')');
  const m = await p.evaluate(() => (i3dItem('wi', 11) || {}).model || null);
  ok(m && m.src === 'file' && m.fmt === 'glb' && /^data:image/.test(m.thumb || ''), 'the reduced model attaches as a .glb with its preview ' + JSON.stringify(m && [m.src, m.fmt]));
  ok(m && m.red && m.red.from === BIG.length && m.red.to <= CAP, 'the item records the before and after size, and after is 25 MB or less ' + JSON.stringify(m && m.red));
  ok(m && m.red && m.red.tris && m.red.tris[1] < m.red.tris[0] && m.red.tris[1] > 1000, 'it has fewer triangles, and still a shape ' + JSON.stringify(m && m.red && m.red.tris));
  const rec = await stored(p, 'm:wi:11');
  ok(rec && rec.n <= CAP && rec.fmt === 'glb' && rec.magic === 0x46546C67, 'the copy on the device is a .glb of 25 MB or less ' + JSON.stringify(rec));
  await p.waitForFunction(() => window._i3dView, null, { timeout: 20000 }).catch(() => {});
  const hint = await p.evaluate(() => (document.querySelector('#i3d-modal .inv-hint') || {}).textContent || '');
  ok(await p.evaluate(() => !!window._i3dView) && /Reduced to fit/.test(hint) && /MB/.test(hint), 'the viewer opens and says the file was reduced to fit (' + hint.slice(-90) + ')');
  await p.evaluate(() => i3dClose());
  // a file under the cap: saved exactly as uploaded
  await p.evaluate(() => i3dPick('wi', 12)); await p.waitForSelector('#i3d-modal input[type=file]', { state: 'attached' });
  await p.setInputFiles('#i3d-modal input[type=file]', { name: 'small.glb', mimeType: 'model/gltf-binary', buffer: SMALL });
  await p.waitForFunction(() => { const x = i3dItem('wi', 12); return !!(x && x.model); }, null, { timeout: 30000 }).catch(() => {});
  const s2 = await stored(p, 'm:wi:12'), m2 = await p.evaluate(() => (i3dItem('wi', 12) || {}).model || null);
  ok(s2 && s2.n === SMALL.length && m2 && !m2.red, 'a file of 25 MB or less is saved byte for byte, with no reduced note ' + JSON.stringify([s2 && s2.n, SMALL.length]));
  await p.evaluate(() => i3dClose());
  // a file too big to reduce on a device: refused with a clear message, the saved model untouched
  const huge = path.join(os.tmpdir(), 'vi-huge-' + process.pid + '.glb'); const fd = fs.openSync(huge, 'w'); fs.ftruncateSync(fd, 151e6); fs.closeSync(fd);
  await p.evaluate(() => i3dPick('wi', 12)); await p.waitForSelector('#i3d-modal input[type=file]', { state: 'attached' });
  await p.setInputFiles('#i3d-modal input[type=file]', huge); await p.waitForTimeout(500);
  const msg3 = await p.evaluate(() => (document.getElementById('i3d-msg') || {}).textContent || '');
  ok(/over 150 MB/.test(msg3) && (await stored(p, 'm:wi:12')).n === SMALL.length, 'a file over 150 MB is refused and nothing is overwritten (' + msg3 + ')');
  fs.unlinkSync(huge);
  const writer = urls.filter(u => /GLTFExporter/.test(u)), three = urls.filter(u => /three@/.test(u));
  ok(writer.length >= 1 && three.every(u => u.indexOf('https://cdn.jsdelivr.net/npm/three@0.128.0/') === 0), 'the file writer comes from the same three.js CDN path as the file readers, and nowhere else (' + writer.join(', ') + ')');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join('|'));
  await b.close(); srv.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
