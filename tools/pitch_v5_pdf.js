// Export deck v5 as a PDF (one 1920x1080 page per slide) from the built site, through the real Worker routing.
// Run from the repo root with Playwright on NODE_PATH:  node tools/pitch_v5_pdf.js
// Writes site/pitch-eligent/pitch/Vault-It-investor-deck-Dec-2026-v5.pdf and shots/pitch-v5/NN.png (git-ignored).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), { pathToFileURL } = require('url');
const ROOT = process.cwd(), DIST = fs.mkdtempSync(path.join(require('os').tmpdir(), 'pv5pdf-')), OUT = path.join(ROOT, 'shots', 'pitch-v5');
fs.mkdirSync(OUT, { recursive: true });
const PDF = path.join(ROOT, 'site', 'pitch-eligent', 'pitch', 'Vault-It-investor-deck-Dec-2026-v5.pdf');
if (!fs.existsSync(PDF)) fs.writeFileSync(PDF, '');   // the site build copies it; the first run writes a placeholder so the build passes
(async () => {
  cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: DIST }, stdio: ['ignore', 'ignore', 'inherit'] });
  const { route } = await import(pathToFileURL(path.join(ROOT, 'worker', 'index.mjs')).href);
  const T = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.js': 'text/javascript' };
  const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'), m = route('vault-it.co', u.pathname), f = m.file && path.join(DIST, m.file);
    if (!f || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
  const BASE = 'http://127.0.0.1:' + srv.address().port, b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 } }), p = await c.newPage();
  await p.goto(BASE + '/pitch-Matt-v5', { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1200);
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: PDF, width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  console.log('pdf', PDF, Math.round(fs.statSync(PDF).size / 1024) + ' KB');
  await b.close(); srv.close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
