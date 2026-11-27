// ptlive.design as built: exact file list, the placeholder home, the form slot, the card's own address; vault-it.co/chrisbowser untouched.
// Real build + real Worker routing, in a temp folder. Run: bash scripts/run-tests.sh test_ptlive_site
require('./lib/vi');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), { pathToFileURL } = require('url');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(__dirname, '..'), DIST = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vaultit-ptlive-'));
(async () => {
  cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: DIST }, stdio: ['ignore', 'ignore', 'inherit'] });
  const tree = fs.readdirSync(path.join(DIST, 'ptlive'), { recursive: true }).map(String).filter((f) => fs.statSync(path.join(DIST, 'ptlive', f)).isFile()).sort();
  ok(JSON.stringify(tree) === JSON.stringify(['404.html', 'chrisbowsercopy.html', 'chrisbowsercopy/chris-bowser.vcf', 'chrisbowsercopy/chris-cutout.webp', 'chrisbowsercopy/logo-letters.png', 'chrisbowsercopy/logo-underline.png', 'chrisbowsercopy/logo.png', 'chrisbowsercopy/ptlive.png', 'chrisbowsercopy/quill.png', 'digital-business-card.html', 'index.html', 'robots.txt']), 'dist/ptlive holds exactly the three pages and the card files: ' + tree.join(', '));
  ok(!fs.existsSync(path.join(DIST, 'ptlive', 'version.json')) && !/supabase|vault-it/i.test(fs.readFileSync(path.join(DIST, 'ptlive', 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '')), 'no app files, no Vault-It on the home page');
  const card = fs.readFileSync(path.join(DIST, 'ptlive', 'chrisbowsercopy.html'), 'utf8'), vault = fs.readFileSync(path.join(DIST, 'landing', 'chrisbowser.html'), 'utf8');
  ok(!/vault-it\.co/.test(card) && !/(?<![\w.@\/-])chrisbowser\//.test(card) && /ptlive\.design\/chrisbowsercopy/.test(card), 'the ptlive card says its own address everywhere and has no vault-it.co or old asset path');
  ok(/href="https:\/\/ptlive\.design\/digital-business-card"/.test(card), 'Get yours points at ptlive.design/digital-business-card');
  ok(/vault-it\.co\/chrisbowser/.test(vault) && /url\(chrisbowser\//.test(vault) && !/ptlive\.design\/chrisbowsercopy/.test(vault), 'vault-it.co/chrisbowser keeps its own address and paths');
  const strip = (h) => h.replace(/<path d="[^"]*"/g, '').replace(/vault-it\.co\/chrisbowser(?!\w)|ptlive\.design\/chrisbowsercopy|\/?chrisbowsercopy?\/|chrisbowser\//g, '').replace(/QR code for [^"]*/, '');
  ok(strip(card).length === strip(vault).length, 'apart from address, paths and QR the two cards are the same source (' + strip(card).length + ' bytes)');
  const { route } = await import(pathToFileURL(path.join(ROOT, 'worker', 'index.mjs')).href);
  const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.vcf': 'text/vcard; charset=utf-8' };
  const srv = http.createServer((req, res) => { const r = route('ptlive.design', new URL(req.url, 'http://x').pathname); const f = r.file && path.join(DIST, r.file); if (!f || !fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'text/plain' }); res.end(fs.readFileSync(f)); }).listen(0);
  const BASE = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch();
  for (const [w, h] of [[390, 844], [1100, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(); const bad = []; const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;   // the card's own web fonts: CI keeps outside hosts unreachable, so they may fail there
    p.on('requestfailed', (r) => { if (!FONTS.test(r.url())) bad.push(r.url()); }); p.on('response', (r) => { if (r.status() >= 400 && !FONTS.test(r.url())) bad.push(r.status() + ' ' + r.url()); });
    for (const u of ['/', '/digital-business-card', '/chrisbowsercopy']) {
      await p.goto(BASE + u, { waitUntil: 'load' }); await p.waitForTimeout(300);
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), u + ' at ' + w + 'px does not scroll sideways');
    }
    await p.goto(BASE + '/', { waitUntil: 'load' });
    const t = await p.evaluate(() => ({ img: document.querySelector('img.mark').naturalWidth, h1: document.querySelector('h1').textContent, mail: document.querySelector('a.mail').getAttribute('href'), txt: document.body.innerText }));
    ok(t.img > 100 && t.h1 === 'PT Live Design' && t.mail === 'mailto:pete@ptlive.design' && /being built/.test(t.txt) && /future-focused creative product design studio based in Lincoln/.test(t.txt), 'home at ' + w + 'px: PT mark loads, name, "being built", mailto pete@ptlive.design');
    ok(!/—|testimonial|client|£|\$|from \d/i.test(t.txt), 'home has no em dash, clients, prices or invented claims');
    await p.goto(BASE + '/digital-business-card', { waitUntil: 'load' });
    ok(await p.evaluate(() => !document.querySelector('form') && /coming soon/.test(document.body.innerText)), 'the form slot is a holding page with no form (the form comes from v09x/vcard-form)');
    await p.goto(BASE + '/chrisbowsercopy/', { waitUntil: 'load' });   // trailing slash: assets still load (absolute paths)
    ok(await p.evaluate(() => [...document.querySelectorAll('.pc-front img')].every((i) => i.complete && i.naturalWidth > 100)), 'the card loads its images at /chrisbowsercopy/ too');
    ok(!bad.length, 'no failed or 4xx requests at ' + w + 'px' + (bad.length ? ': ' + bad.join(', ') : ''));
    if (process.env.SHOTS) { const d = process.env.SHOTS; for (const [u, n] of [['/', 'home'], ['/digital-business-card', 'form-slot'], ['/chrisbowsercopy', 'card']]) { await p.goto(BASE + u, { waitUntil: 'load' }); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(d, n + '-' + w + '.png') }); } }
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
