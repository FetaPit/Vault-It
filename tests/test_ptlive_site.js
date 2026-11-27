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
  ok(JSON.stringify(tree) === JSON.stringify(['404.html', 'brand-hero.js', 'chrisbowsercopy.html', 'chrisbowsercopy/chris-bowser.vcf', 'chrisbowsercopy/chris-cutout.webp', 'chrisbowsercopy/logo-letters.png', 'chrisbowsercopy/logo-underline.png', 'chrisbowsercopy/logo.png', 'chrisbowsercopy/ptlive.png', 'chrisbowsercopy/quill.png', 'digital-business-card.html', 'fonts/OFL-Chakra-Petch.txt', 'fonts/OFL-DM-Sans.txt', 'fonts/OFL-Oxanium.txt', 'fonts/OFL-Share-Tech-Mono.txt', 'fonts/OFL-Syne.txt', 'fonts/chakra-petch-700.woff2', 'fonts/dm-sans-latin-400-normal.woff2', 'fonts/oxanium-latin-200-normal.woff2', 'fonts/oxanium-latin-300-normal.woff2', 'fonts/oxanium-latin-400-normal.woff2', 'fonts/share-tech-mono-latin-400-normal.woff2', 'fonts/syne-latin-800-normal.woff2', 'index.html', 'robots.txt']), 'dist/ptlive holds exactly the three pages and the card files: ' + tree.join(', '));
  { const home = fs.readFileSync(path.join(DIST, 'ptlive', 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, ''); ok(!fs.existsSync(path.join(DIST, 'ptlive', 'version.json')) && !/supabase/i.test(home) && (home.match(/https?:\/\/[^"' )]+/g) || []).every((u) => /^https?:\/\/(vault-it\.co\/?|www\.w3\.org\/)/.test(u)), 'no app files and no Supabase; the only outside link on the home page is vault-it.co'); }
  const card = fs.readFileSync(path.join(DIST, 'ptlive', 'chrisbowsercopy.html'), 'utf8'), vault = fs.readFileSync(path.join(DIST, 'landing', 'chrisbowser.html'), 'utf8');
  ok(!/vault-it\.co/.test(card) && !/(?<![\w.@\/-])chrisbowser\//.test(card) && /ptlive\.design\/chrisbowsercopy/.test(card), 'the ptlive card says its own address everywhere and has no vault-it.co or old asset path');
  ok(/href="https:\/\/ptlive\.design\/digital-business-card"/.test(card), 'Get yours points at ptlive.design/digital-business-card');
  ok(/vault-it\.co\/chrisbowser/.test(vault) && /url\(chrisbowser\//.test(vault) && !/ptlive\.design\/chrisbowsercopy/.test(vault), 'vault-it.co/chrisbowser keeps its own address and paths');
  const strip = (h) => h.replace(/<path d="[^"]*"/g, '').replace(/vault-it\.co\/chrisbowser(?!\w)|ptlive\.design\/chrisbowsercopy|\/?chrisbowsercopy?\/|chrisbowser\//g, '').replace(/QR code for [^"]*/, '');
  ok(strip(card).length === strip(vault).length, 'apart from address, paths and QR the two cards are the same source (' + strip(card).length + ' bytes)');
  const { route } = await import(pathToFileURL(path.join(ROOT, 'worker', 'index.mjs')).href);
  const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.vcf': 'text/vcard; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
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
    const t = await p.evaluate(() => ({ img: document.querySelector('img.mark') ? document.querySelector('img.mark').naturalWidth : 999, h1: document.querySelector('h1').textContent, mail: document.querySelector('a.mail').getAttribute('href'), txt: document.body.innerText }));
    ok(t.img > 100 && t.h1 === 'PT Live Design' && t.mail === 'mailto:pete@ptlive.design' && /Schematics being drawn/i.test(t.txt) && !/being built/i.test(t.txt) && /future-focused creative product design studio based in Lincoln/.test(t.txt), 'home at ' + w + 'px: PT mark, name, "Schematics being drawn", mailto pete@ptlive.design');
    ok(!/—|testimonial|client|£|\$|from \d/i.test(t.txt), 'home has no em dash, clients, prices or invented claims');

    // the schematic, the Vault-It tile and its link (owner, 27 Nov 2026)
    await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForTimeout(600);
    await p.waitForTimeout(7500);   // the schematic has finished: the outline has become the solid logo
    { const f = await p.evaluate(() => [...document.querySelectorAll('#pt-draw .ln')].map((e) => { const c = getComputedStyle(e); return c.fill + '|' + c.fillOpacity + '|' + c.strokeOpacity; }));
      ok(f.length === 2 && f[0] === 'rgb(255, 255, 255)|1|0' && f[1] === 'rgb(0, 103, 128)|1|0', 'the drawn outline ends as the solid logo: white P, teal T (' + f.join(' ; ') + ')'); }
    const bv = await p.evaluate(() => { const g = (s) => document.querySelector(s), cs = (e, k) => e && getComputedStyle(e)[k], wm = g('#vi-tile .wm'), b = g('#vi-tile .btn'), red = g('.vi-neon-red'), gold = g('.vi-neon-gold');
      return { wmFont: cs(wm, 'fontFamily'), wmW: cs(wm, 'fontWeight'), itColor: cs(wm && wm.querySelector('b'), 'color'), dot: !!(wm && wm.querySelector('.dot')), lbl: (g('#vi-tile .lbl') || {}).textContent, btnFont: cs(b, 'fontFamily'), btnBg: cs(b, 'backgroundImage'), btnR: cs(b, 'borderRadius'), redT: red && red.dataset.t, goldT: gold && gold.dataset.t, tagFont: cs(g('#vi-tile .tag'), 'fontFamily'), body: cs(g('#vi-tile'), 'fontFamily'), teal: getComputedStyle(g('#vi-tile')).getPropertyValue('--teal'), svgText: document.querySelectorAll('#pt-draw text').length, oldBrand: !!g('.kick, .join, .frame'), oxInTile: /Oxanium/.test(cs(g('#vi-tile .wm'), 'fontFamily') + cs(g('#vi-tile .btn'), 'fontFamily') + cs(g('#vi-tile .tag'), 'fontFamily')) }; });
    ok(/Syne/.test(bv.wmFont) && bv.wmW === '800' && bv.dot && /68, 192, 185/.test(bv.itColor), 'tile wordmark is the brand one: Syne 800, brick, It in teal (' + bv.wmFont + ' ' + bv.wmW + ' ' + bv.itColor + ')');
    ok(bv.redT === 'red' && bv.goldT === 'home', 'tagline uses the brand neon on red and home');
    ok(/Chakra Petch/.test(bv.btnFont) && /gradient/.test(bv.btnBg) && bv.btnR === '10px' && /Chakra Petch/.test(bv.tagFont) && /DM Sans/.test(bv.body), 'button is the brand primary (Chakra Petch 700, teal gradient, 10px radius), body DM Sans');
    ok(bv.teal.trim().toUpperCase() === '#44C0B9' && !bv.oxInTile && !bv.oldBrand, 'tile tokens come from brand/vault-it-tokens.css, no PT Live face leaks into the tile, no leftover invented parts (' + bv.teal + ')');
    ok(bv.lbl === 'Private beta · 30 days free · Built in the UK' && bv.svgText === 0, 'tile label is the landing page\'s own, and the schematic carries no invented text');
    const v = await p.evaluate(() => { const tile = document.querySelector('#vi-tile'), cv = tile && tile.querySelector('canvas'), join = [...document.querySelectorAll('a')].find((a) => /Join the Vault-It beta/.test(a.textContent)), pub = [...document.querySelectorAll('*')].find((e) => e.children.length < 3 && /^\s*Published by\s*PT Live Design\s*$/i.test(e.textContent || ''));
      const h1 = document.querySelector('h1'), fam = h1 && getComputedStyle(h1).fontFamily;
      return { tile: !!tile, canvas: !!cv, cw: cv ? cv.getBoundingClientRect().width : 0, join: join && join.href, joinH: join && join.getBoundingClientRect().height, pubBelow: !!(tile && pub && (tile.compareDocumentPosition(pub) & Node.DOCUMENT_POSITION_FOLLOWING) && pub.getBoundingClientRect().top >= tile.getBoundingClientRect().bottom - 1),
        outline: document.querySelectorAll('#pt-draw path.ln').length, fam, font: document.fonts.check('200 20px Oxanium'), fca: /Not regulated by the FCA/.test(document.body.innerText) }; });
    ok(v.tile && v.canvas && v.cw > 200, 'the Vault-It tile with its 3D canvas is on the home page at ' + w + 'px');
    ok(v.join === 'https://vault-it.co/' && v.joinH >= 40, '"Join the Vault-It beta" links to https://vault-it.co and is a tappable size (' + v.joinH + 'px)');
    ok(v.pubBelow, '"Published by PT Live Design" sits under the tile');
    ok(v.outline >= 2, 'the PT logo outline is drawn as SVG lines (' + v.outline + ' paths)');
    ok(/Oxanium/.test(v.fam) && v.font, 'the headline is set in the self-hosted Oxanium (' + v.fam + ')');
    ok(v.fca, 'the tile keeps "Not regulated by the FCA" visible');
    const nz = async () => p.evaluate(() => { const cv = document.querySelector('#vi-tile canvas'), c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 40) if (d[i] > 20) n++; return n; });
    await p.evaluate(() => document.querySelector('#vi-tile').scrollIntoView()); await p.waitForTimeout(1500); const n1 = await nz(); await p.waitForTimeout(3000); const n2 = await nz();
    ok(n1 > 200 && n2 > n1, 'the 3D house engine draws and the house grows (' + n1 + ' then ' + n2 + ' lit samples)');
    const hosts = await p.evaluate(() => performance.getEntriesByType('resource').map((r) => new URL(r.name).host).filter((h) => h !== location.host));
    ok(!hosts.length, 'the home page loads nothing from outside hosts' + (hosts.length ? ': ' + hosts.join(',') : ''));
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
