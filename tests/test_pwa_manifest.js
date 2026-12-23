// PWA hygiene for the Google Play (Trusted Web Activity) wrapper (owner, 8 Dec 2026: "start progressing the app for publishing on Google Play").
// The manifest carries a stable id, scope, language, categories; maskable icons exist as real PNG files inside the safe zone, the built site
// serves them, nothing 404s, no screenshots or outside hosts are added, and assetlinks.json is served by the Worker, see tests/test_assetlinks.mjs.
// Run: node tests/test_pwa_manifest.js
const fs = require('fs'), path = require('path'), cp = require('child_process');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(__dirname, '..');
const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
ok(m.name === 'Vault-It' && m.short_name === 'Vault-It' && m.start_url === './' && m.background_color === '#080808' && m.theme_color === '#080808' && m.display === 'standalone', 'name, short_name, start_url, colours and display are unchanged');
ok(m.id === '/' && m.scope === './' && m.lang === 'en-GB' && m.dir === 'ltr', 'stable id "/", scope "./", lang en-GB, dir ltr');
ok(Array.isArray(m.categories) && m.categories.includes('finance') && m.categories.includes('lifestyle'), 'categories include finance and lifestyle');
ok(m.screenshots === undefined, 'no screenshots entry (no real screenshot files are served from the app host yet)');
const icons = m.icons || [];
ok(icons.some(i => i.type === 'image/svg+xml' && i.purpose === 'any') && icons.some(i => i.sizes === '192x192' && !/maskable/.test(i.purpose || '')) && icons.some(i => i.sizes === '512x512' && !/maskable/.test(i.purpose || '')), 'the existing "any" icons (SVG, 192, 512) are kept');
const mask = icons.filter(i => i.purpose === 'maskable');
ok(['192x192', '512x512'].every(s => mask.some(i => i.sizes === s && i.type === 'image/png')), 'maskable 192 and 512 PNG icons are listed');
ok(icons.every(i => !i.purpose || /^(any|maskable)$/.test(i.purpose)), 'no combined "any maskable" purpose (separate files for each)');

function png(file) {   // minimal PNG reader: size and the pixel at (x, y) via zlib
  const b = fs.readFileSync(file), z = require('zlib'); if (b.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), ct = b[25], bd = b[24]; let o = 8; const idat = [];
  while (o < b.length) { const n = b.readUInt32BE(o), t = b.toString('latin1', o + 4, o + 8); if (t === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + n)); o += 12 + n; }
  const raw = z.inflateSync(Buffer.concat(idat)), bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0, st = w * bpp + 1, out = Buffer.alloc(w * h * bpp);
  for (let y = 0; y < h; y++) { const f = raw[y * st]; for (let x = 0; x < w * bpp; x++) { const a = x >= bpp ? out[y * w * bpp + x - bpp] : 0, up = y ? out[(y - 1) * w * bpp + x] : 0, c = x >= bpp && y ? out[(y - 1) * w * bpp + x - bpp] : 0; let v = raw[y * st + 1 + x];
    if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1; else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; } out[y * w * bpp + x] = v & 255; } }
  return { w, h, bpp, bd, px: (x, y) => Array.from(out.subarray((y * w + x) * bpp, (y * w + x) * bpp + 3)) };
}
for (const i of mask) {
  const f = path.join(ROOT, i.src.replace(/^\.\//, '')), n = parseInt(i.sizes);
  ok(!/^data:/.test(i.src) && fs.existsSync(f), 'maskable ' + i.sizes + ' is a real file that exists: ' + i.src);
  if (!fs.existsSync(f)) continue;
  const p = png(f); ok(p.w === n && p.h === n && p.bd === 8, i.sizes + ' file is really ' + n + 'x' + n);
  const bg = [8, 8, 8], same = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < 3);
  ok([[0, 0], [n - 1, 0], [0, n - 1], [n - 1, n - 1], [n >> 1, 1], [1, n >> 1]].every(([x, y]) => same(p.px(x, y), bg)), i.sizes + ' is full-bleed #080808 at the corners and edges');
  // safe zone: a circle of 80% of the size. Every non-background pixel must sit inside it
  let outside = 0, ink = 0; const c = n / 2, r = 0.4 * n + 1;
  for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { if (!same(p.px(x, y), bg)) { ink++; if (Math.hypot(x + .5 - c, y + .5 - c) > r) outside++; } }
  ok(ink > n && outside === 0, i.sizes + ' logo is drawn and sits inside the central 80% safe zone (outside pixels: ' + outside + ')');
}
// the built site serves them, and nothing the manifest names 404s
const DIST = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vaultit-pwa-'));
cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, WORKERS_CI_COMMIT_SHA: 'abc123', SITE_OUT: DIST }, stdio: ['ignore', 'ignore', 'inherit'] });
const bm = JSON.parse(fs.readFileSync(path.join(DIST, 'app', 'manifest.webmanifest'), 'utf8'));
ok(JSON.stringify(bm) === JSON.stringify(m), 'build output carries the same manifest');
for (const i of bm.icons) if (!/^data:/.test(i.src)) ok(fs.existsSync(path.join(DIST, 'app', i.src.replace(/^\.\//, ''))), 'built app serves icon ' + i.src);
ok(!/https?:\/\//.test(JSON.stringify(bm)), 'the manifest names no outside host');
ok(!fs.existsSync(path.join(DIST, 'app', '.well-known', 'assetlinks.json')) && !fs.existsSync(path.join(ROOT, 'docs', 'play', 'assetlinks.json')), 'assetlinks.json is served by the Worker, not shipped as a file (tests/test_assetlinks.mjs checks it)');
// the Play notes and the template
const tpl = path.join(ROOT, 'docs', 'play', 'assetlinks.template.json'), rd = path.join(ROOT, 'docs', 'play', 'README.md');
ok(fs.existsSync(tpl) && fs.existsSync(rd), 'docs/play has the assetlinks template and README');
if (fs.existsSync(tpl)) { const t = JSON.parse(fs.readFileSync(tpl, 'utf8')); ok(Array.isArray(t) && t[0].relation[0] === 'delegate_permission/common.handle_all_urls' && t[0].target.namespace === 'android_app' && /SHA/i.test(JSON.stringify(t)) && /REPLACE/.test(JSON.stringify(t)), 'template is a clearly marked placeholder'); }
if (fs.existsSync(rd)) { const t = fs.readFileSync(rd, 'utf8'); ok(/App integrity/.test(t) && /\.well-known\/assetlinks\.json/.test(t) && /application\/json/.test(t) && /worker\/index\.mjs/.test(t) && /tools\/build_site\.js/.test(t), 'README says where the fingerprint comes from and what the worker and build must serve'); ok(!/—/.test(t), 'no em dashes'); }
console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
