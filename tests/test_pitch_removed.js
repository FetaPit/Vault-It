// The old public pitch decks are taken down (owner, 31 Dec 2026: "take down the old Matt pitch pages"): every old address returns not found,
// their sources are gone, nothing links to them. The few /pitch/ files the private deck loads stay. Node only.
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const PAGES = ['pitch-Eligent', 'pitch-eligent', 'pitch-Eligent-presenter', 'pitch-eligent-presenter', 'pitch-Eligent-answers', 'pitch-eligent-answers', 'pitch-Alternate', 'pitch-alternate', 'pitch-Matt', 'pitch-matt', 'pitch-Matt-v5', 'pitch-matt-v5'];
const FILES = ['pitch/Vault-It-alternate-deck-Dec-2026.pdf', 'pitch/Vault-It-investor-deck-Dec-2026-v5.pdf', 'pitch/Vault-It-investor-deck-Nov-2026.pdf', 'pitch/clip-app.mp4', 'pitch/sam-persona.svg', 'pitch/founder.jpg', 'pitch/house-poster.jpg', 'pitch/fonts/chakra-petch-700.woff2', 'pitch/lcfc-innovation-lab-logo.svg'];
const KEPT = ['house-build.mp4', 'house-still.jpg', 'live-nw.jpg', 'live-trk.jpg', 'logo-full.png', 'logo-mid.png', 'nw3d-live.js'];

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gone-')), DIST = path.join(tmp, 'dist');
  const b = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: DIST }, encoding: 'utf8' });
  ok(b.status === 0, 'site builds' + (b.status ? ' ' + b.stderr : ''));
  const worker = (await import('file://' + path.join(ROOT, 'worker', 'index.mjs'))).default;
  const env = { ASSETS: { fetch: async (req) => { const f = path.join(DIST, new URL(req.url).pathname); return fs.existsSync(f) && fs.statSync(f).isFile() ? new Response(fs.readFileSync(f)) : new Response('no', { status: 404 }); } } };
  const status = async (u) => (await worker.fetch(new Request(u), env)).status;
  for (const host of ['https://vault-it.co', 'https://x-vault-it.ptlived.workers.dev']) {
    const up = [];
    for (const p of [...PAGES, ...PAGES.map((x) => x + '.html'), ...FILES, ...PAGES.map((x) => 'landing/' + x)]) if (await status(host + '/' + p) !== 404) up.push(p);
    ok(up.length === 0, host + ': every old deck address returns not found ' + up.join(' '));
    const missing = []; for (const f of KEPT) if (await status(host + '/pitch/' + f) !== 200) missing.push(f);
    ok(missing.length === 0, host + ': the files the private deck loads are still served ' + missing.join(' '));
  }
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(ROOT, path.join(d, e.name)).replace(/\\/g, '/')]);
  const left = walk(path.join(ROOT, 'site', 'pitch-eligent')).sort();
  ok(JSON.stringify(left) === JSON.stringify(KEPT.map((f) => 'site/pitch-eligent/pitch/' + f).sort()), 'only those files are left in site/pitch-eligent: ' + left.join(' '));
  const linking = walk(path.join(ROOT, 'site')).concat('landing.html', 'worker/index.mjs', 'tools/build_site.js', '.github/workflows/auto-release.yml')
    .filter((f) => /\.(html|js|mjs|yml|txt|webmanifest)$/.test(f) && /pitch-(Eligent|Alternate|Matt)/i.test(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\s*(\/\/|#).*$/gm, '').replace(/site\/pitch-eligent\/pitch\//g, '')));
  ok(linking.length === 0, 'no page, worker, build or release check points at them ' + linking.join(' '));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e.stack); process.exit(1); });
