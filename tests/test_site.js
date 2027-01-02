// The Cloudflare site: what gets published, which folder each host is served from, redirects, 404s, methods and headers.
// Runs the real build script and the real Worker against a stand-in for the assets binding (no Cloudflare needed).
const fs = require('fs'), path = require('path'), cp = require('child_process'), { pathToFileURL } = require('url');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(__dirname, '..'), DIST = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vaultit-site-'));   // built into a temp folder, never the shared dist/

(async () => {
  cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, WORKERS_CI_COMMIT_SHA: 'abc123', SITE_OUT: DIST }, stdio: ['ignore', 'ignore', 'inherit'] });
  const tree = (d) => fs.readdirSync(path.join(DIST, d), { recursive: true }).map(String).filter((f) => fs.statSync(path.join(DIST, d, f)).isFile() && !/^models[\\/]/.test(f)).sort();   // models/ is checked on its own below
  ok(JSON.stringify(tree('app')) === JSON.stringify(['404.html', 'img/founder.jpg', ...['apartment', 'detached', 'flat', 'mansion', 'semi', 'terraced'].flatMap(t => ['day', 'night'].flatMap(th => ['mp4', 'webm', 'webp'].map(x => 'img/homes/' + t + '-' + th + '.' + x))), 'img/icons/android-launcher-512.png', 'img/icons/maskable-192.png', 'img/icons/maskable-512.png', 'img/signin-house-bg-day.webp', 'img/signin-house-bg-night.webp', 'index.html', 'logo.png', 'manifest.webmanifest', 'og-image.png', 'recover.html', 'robots.txt', 'sw.js', 'vendor/supabase-js-2.50.0.LICENSE', 'vendor/supabase-js-2.50.0.js', 'version.json']), 'app site contains only the app, the recovery page, the welcome house clips (img/homes, 30 Nov 2026), the manifest, its maskable icons (Google Play prep, 8 Dec 2026) and service worker, supabase-js (our own copy, v0.96) and its licence, logo, share image, robots, 404 and version: ' + tree('app'));
  { const mt = fs.readdirSync(path.join(DIST, 'app', 'models'), { recursive: true }).map(String).filter((f) => fs.statSync(path.join(DIST, 'app', 'models', f)).isFile()); const cat = JSON.parse(fs.readFileSync(path.join(DIST, 'app', 'models', 'catalog.json'), 'utf8')).models;
    ok(mt.includes('catalog.json') && mt.includes('CREDITS.md') && mt.every((f) => /^(catalog\.json|CREDITS\.md|glb[\\/][\w.-]+\.glb|thumb[\\/][\w.-]+\.webp)$/.test(f)) && cat.every((m) => mt.includes(m.file.replace(/\//g, path.sep)) && mt.includes(m.thumb.replace(/\//g, path.sep))), 'v0.9.1 E30: the app site carries the 3D model library (catalogue, credits, every model and thumbnail it names) and nothing else under models/'); }
  ok(JSON.stringify(tree('landing')) === JSON.stringify(['404.html', 'brand-hero.js', 'delete-account.html', 'email/lockup.gif', 'fonts/chakra-petch-300.woff2', 'fonts/chakra-petch-400.woff2', 'fonts/chakra-petch-700.woff2', 'fonts/chakra-petch-figures-700.woff2', 'guides/budgeting-without-connecting-your-bank.html', 'house-deposit-calculator.html', ...[0, 100, 25, 50, 75].flatMap(s => ['day', 'night'].map(t => 'img/deposit/house-' + s + '-' + t + '.webp')), 'img/deposit/key.webp', 'img/founder.jpg', 'img/step-1-numbers.jpg', 'img/step-2-picture.jpg', 'img/step-3-house.jpg', 'index.html', 'llms.txt', 'og-image.png', 'pete-sw.js', 'pete.html', 'pete/house-corner.jpg', 'pete/house-corner.mp4', 'pete/icon-192.png', 'pete/icon-512.png', 'pete/manifest.webmanifest', 'pete/pete-thickett-vault-it.vcf', 'pete/ptlive.png', 'pitch/house-build.mp4', 'pitch/house-still.jpg', 'pitch/live-nw.jpg', 'pitch/live-trk.jpg', 'pitch/logo-full.png', 'pitch/logo-mid.png', 'pitch/nw3d-live.js', 'privacy.html', 'robots.txt', 'sign-up.html', 'sign-up/confirm.html', 'sign-up/style.css', 'sign-up/thanks.html', 'sign-up/unsubscribe.html', 'sitemap.xml', 'terms.html']), 'landing site contains only the sign-up page, the house deposit calculator and its stills, its follow-on pages and images, the e-mail logo, share image, the seven /pitch/ media files the private deck loads (no deck page or PDF), the privacy, terms and delete-account pages, fonts, robots, sitemap, llms.txt and 404: ' + tree('landing'));
  ok(fs.readdirSync(DIST).sort().join() === 'app,landing', 'nothing else is published (no tests, docs, notes or function code)');
  ok(JSON.parse(fs.readFileSync(path.join(DIST, 'app', 'version.json'), 'utf8')).sha === 'abc123', 'version.json records the commit being built');
  ok(/<title>Vault/i.test(fs.readFileSync(path.join(DIST, 'app', 'index.html'), 'utf8')) && /Start 30 days free/.test(fs.readFileSync(path.join(DIST, 'landing', 'index.html'), 'utf8')), 'index pages are the right ones');

  const W = (await import(pathToFileURL(path.join(ROOT, 'worker', 'index.mjs')).href)).default;
  const asked = [];   // every path the Worker asks the assets binding for
  const ASSETS = { fetch: async (req) => { asked.push(new URL(req.url).pathname); const p = path.join(DIST, decodeURIComponent(new URL(req.url).pathname)); const inside = p.startsWith(DIST + path.sep);
    if (!inside || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return new Response('nf', { status: 404 });
    const ext = path.extname(p); return new Response(req.method === 'HEAD' ? null : fs.readFileSync(p), { headers: { 'Content-Type': { '.html': 'text/html', '.json': 'application/json', '.txt': 'text/plain', '.png': 'image/png' }[ext] || 'application/octet-stream' } }); } };
  const get = async (u, init) => { const r = await W.fetch(new Request(u, init), { ASSETS }); return { s: r.status, h: r.headers, t: await r.text() }; };

  let r = await get('https://app.vault-it.co/');
  ok(r.s === 200 && /<title>Vault/i.test(r.t), 'app.vault-it.co/ serves the app');
  r = await get('https://app.vault-it.co/recover'); ok(r.s === 200 && /Vault/.test(r.t), '/recover serves the recovery page (clean URL)');
  r = await get('https://app.vault-it.co/recover.html'); ok(r.s === 200, '/recover.html works too');
  { // v0.96: supabase-js is served from the app's own address, the exact file the page pins (sha384), cached for a year as a versioned file
    const crypto = require('crypto'), html0 = fs.readFileSync(path.join(DIST, 'app', 'index.html'), 'utf8'), pin = (/<script src="\.\/vendor\/supabase-js-2\.50\.0\.js" integrity="(sha384-[^"]+)"/.exec(html0) || [])[1];
    const raw = await W.fetch(new Request('https://app.vault-it.co/vendor/supabase-js-2.50.0.js'), { ASSETS }), buf = Buffer.from(await raw.arrayBuffer());
    ok(raw.status === 200 && !!pin && 'sha384-' + crypto.createHash('sha384').update(buf).digest('base64') === pin && /immutable/.test(raw.headers.get('cache-control') || ''), 'app.vault-it.co/vendor/supabase-js-2.50.0.js is served, matches the hash the page pins, and is cached as immutable (' + raw.headers.get('cache-control') + ')');
    r = await get('https://vault-it.co/vendor/supabase-js-2.50.0.js'); ok(r.s === 404, 'the landing host does not serve it');
    r = await get('https://app.vault-it.co/index.html'); ok(!/immutable/.test(r.h.get('cache-control') || ''), 'the page itself is never cached as immutable'); }
  r = await get('https://app.vault-it.co/version.json'); ok(r.s === 200 && JSON.parse(r.t).sha === 'abc123' && r.h.get('cache-control') === 'no-store', 'version.json is served and never cached');
  r = await get('https://vault-it.co/'); ok(r.s === 200 && /Start 30 days free/.test(r.t), 'vault-it.co/ serves the landing page');
  r = await get('https://vault-it.co/sign-up'); ok(r.s === 200 && /Start 30 days free/.test(r.t) && /rel="canonical" href="https:\/\/vault-it.co\/"/.test(r.t), 'vault-it.co/sign-up serves the landing page (canonical is the homepage since the 30 Nov trial redesign)');
  // No investor deck is published (owner, 1 Jan 2027: old ask and old prices); the sources stay in site/pitch-eligent
  for (const p of require('../tools/pitch_files').DECKS.map(([, to]) => '/' + to.replace(/\.html$/, '')).filter((p) => !/^\/pitch\/(house-build|house-still|nw3d-live|live-nw|live-trk|logo-full|logo-mid)\./.test(p)).concat('/pitch-Matt', '/pitch-Matt-v5', '/pitch-Eligent.html')) { r = await get('https://vault-it.co' + p); if (r.s !== 404) ok(false, p + ' still published → ' + r.s); }
  ok(/site\/pitch-eligent/.test(fs.readFileSync(path.join(ROOT, '_config.yml'), 'utf8')), 'GitHub Pages (the older address) is told to leave the decks out');
  ok(/^ {2}- docs$/m.test(fs.readFileSync(path.join(ROOT, '_config.yml'), 'utf8')), 'and the internal notes in docs/');
  ok(!['index.html', 'landing.html', 'recover.html', 'sw.js', 'manifest.webmanifest'].some((f) => /(href=|src=|fetch\()\s*["'](\.?\/)?docs\//.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))), 'the app and public pages load nothing from docs/');
  ok(!/pitch/i.test(fs.readFileSync(path.join(ROOT, '.github/workflows/auto-release.yml'), 'utf8')), 'the release live check does not expect a deck to answer');
  for (const p of ['/sign-up/thanks', '/sign-up/confirm', '/sign-up/unsubscribe', '/sign-up/style.css']) { r = await get('https://vault-it.co' + p); if (r.s !== 200) ok(false, p + ' → ' + r.s); }
  ok(true, 'the follow-on pages and images are served');
  r = await get('https://my-branch-vault-it.pete.workers.dev/landing/sign-up/thanks'); ok(r.s === 200 && /check your inbox/i.test(r.t), 'previews serve the follow-on pages under /landing/');
  r = await get('https://vault-it.co/version.json'); ok(r.s === 404, 'the landing host does not serve the app’s files');
  r = await get('https://vault-it.co/app/index.html'); ok(r.s === 404, 'the landing host cannot reach the app folder by path');
  r = await get('https://app.vault-it.co/landing/index.html'); ok(r.s === 404, 'the app host cannot reach the landing folder by path');
  r = await get('https://www.vault-it.co/pricing?x=1#f'); ok(r.s === 301 && r.h.get('location') === 'https://vault-it.co/pricing?x=1', 'www redirects to the bare domain, keeping path and query');
  r = await get('https://my-branch-vault-it.pete.workers.dev/'); ok(r.s === 200 && /<title>Vault/i.test(r.t) && r.h.get('x-robots-tag') === 'noindex', 'a preview link serves the app and is marked noindex');
  r = await get('https://my-branch-vault-it.pete.workers.dev/landing/'); ok(r.s === 200 && /Start 30 days free/.test(r.t), 'a preview link serves the landing page under /landing/');
  r = await get('https://app.vault-it.co/nope'); ok(r.s === 404 && /does not exist/.test(r.t) && /text\/html/.test(r.h.get('content-type')), 'unknown pages get the 404 page with a 404 status');
  const evils = ['/../index.html', '/%2e%2e/landing/index.html', '/..%2Flanding/index.html', '/a/../../landing/index.html', '/%00', '/%5C..%5Clanding%5Cindex.html', '/%E0%A4%A',
    '/.%09./landing/index.html', '/%252e%252e/landing/index.html', '/.%0d%0a./landing/index.html', '/.%0a./landing/index.html', '/%2e/landing/index.html', '//landing/index.html', '/landing//index.html', '/index.html%00.png', '/%C0%AE%C0%AE/landing/index.html'];
  let leaked = [];
  for (const host of ['app.vault-it.co', 'vault-it.co']) for (const evil of evils) {
    asked.length = 0; r = await get('https://' + host + evil); const other = host === 'app.vault-it.co' ? '/landing/' : '/app/';
    if ((r.s === 200 && (host === 'app.vault-it.co' ? /Start 30 days free/ : /<title>Vault-It — From Debt/).test(r.t) && false) || asked.some(a => a.startsWith(other))) leaked.push(host + evil);
    if (r.s === 200 && asked.some(a => !a.startsWith(host === 'app.vault-it.co' ? '/app/' : '/landing/'))) leaked.push(host + evil + ' (200 from outside)');
  }
  ok(leaked.length === 0, 'no path trick (encoded dots, tabs/newlines, double encoding, overlong UTF-8, null bytes, backslashes, double slashes) ever asks for another site’s folder' + (leaked.length ? ': ' + leaked.join(' | ') : ''));
  r = await get('https://vault-it.co/.%09./app/version.json'); ok(r.s === 404, 'the version file cannot be reached through the landing host by any trick');
  r = await get('https://app.vault-it.co/.%09./landing/index.html'); ok(r.s === 404 && !/Start 30 days free/.test(r.t), 'the landing page cannot be served on the app origin');
  r = await get('http://app.vault-it.co/recover?x=1'); ok(r.s === 301 && r.h.get('location') === 'https://app.vault-it.co/recover?x=1', 'plain http is redirected to https (path and query kept)');
  r = await get('http://vault-it.co/'); ok(r.s === 301 && r.h.get('location') === 'https://vault-it.co/', '…on the landing domain too');
  r = await get('http://my-branch.pete.workers.dev/'); ok(r.s === 200, 'previews and local development are not forced to https');
  r = await get('https://app.vault-it.co./'); ok(r.s === 200 && /<title>Vault/i.test(r.t) && !r.h.get('x-robots-tag'), 'a trailing-dot host is treated as the same production host');
  for (const h of ['evilvault-it.co', 'vault-it.co.evil.com', 'x.vault-it.co', 'app.vault-it.co.workers.dev.example', 'localhost.evil.com']) { r = await get('https://' + h + '/'); if (r.s !== 404) ok(false, 'unknown host served: ' + h + ' → ' + r.s); }
  ok(true, 'unknown hosts get a 404');
  r = await get('https://app.vault-it.co/', { method: 'POST', body: 'x' }); ok(r.s === 405 && r.h.get('allow') === 'GET, HEAD', 'POST is refused');
  r = await get('https://app.vault-it.co/', { method: 'HEAD' }); ok(r.s === 200 && r.t === '', 'HEAD works');
  r = await get('https://app.vault-it.co/');
  const H = r.h; ok(/max-age=\d{7,}/.test(H.get('strict-transport-security')) && H.get('x-content-type-options') === 'nosniff' && H.get('x-frame-options') === 'DENY' && /strict-origin/.test(H.get('referrer-policy')) && /camera=\(\)/.test(H.get('permissions-policy')), 'security headers on every response');
  ok(/frame-ancestors 'none'/.test(H.get('content-security-policy')) && /object-src 'none'/.test(H.get('content-security-policy')), 'the app cannot be framed (clickjacking) and loads no plug-ins');
  ok(H.get('cache-control') === 'no-cache' && !H.get('x-robots-tag'), 'HTML is always revalidated; production is not marked noindex');
  r = await get('https://app.vault-it.co/nope'); ok(!!r.h.get('strict-transport-security'), 'headers are on error pages and redirects too');
  r = await get('https://www.vault-it.co/'); ok(!!r.h.get('strict-transport-security') && r.s === 301, '…and on redirects');
  console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})();
