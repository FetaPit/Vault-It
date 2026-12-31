// vault-it.co/investor: the encrypted private deck (tools/encrypt_deck.js, docs/DECK_PRIVATE.md). Placeholder deck and throwaway
// password only. Round trip in a real browser through the real Worker routing, wrong password, no plaintext in the committed page,
// noindex, robots disallow, not in the sitemap, no outside hosts.
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const PASSWORD = 'throwaway-test-password-only', MARKER = 'PLAINTEXT-MARKER-7f3a';
const DECK = '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>Test deck</title></head><body><section id="s">' + MARKER + ' café</section><script>const form=1;document.body.dataset.ran="yes"</script></body></html>';
const TOOL = path.join(ROOT, 'tools', 'encrypt_deck.js');
const run = (args, pw) => cp.spawnSync(process.execPath, [TOOL, ...args], { env: { ...process.env, DECK_PASSWORD: pw }, encoding: 'utf8' });

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-'));
  const src = path.join(tmp, 'deck.html'), out = path.join(tmp, 'page.html'); fs.writeFileSync(src, DECK);
  const r = run([src, '--out', out], PASSWORD);
  ok(r.status === 0, 'tool encrypts the deck' + (r.status ? ' ' + r.stderr : ''));
  ok(!(r.stdout + r.stderr).includes(PASSWORD), 'tool never prints the password');
  ok(run([src, '--out', out + '.x'], 'short').status !== 0 && !fs.existsSync(out + '.x'), 'short password refused');
  const inRepo = path.join(ROOT, 'deck-plain-test.html');
  try { fs.writeFileSync(inRepo, DECK); ok(run([inRepo, '--out', out + '.y'], PASSWORD).status !== 0 && !fs.existsSync(out + '.y'), 'plaintext inside the repo refused'); }
  finally { fs.rmSync(inRepo, { force: true }); }

  const html = fs.readFileSync(out, 'utf8');
  const d = JSON.parse(html.match(/id="deck-data" type="application\/json">([^<]+)</)[1]);
  ok(d.iter >= 600000 && Buffer.from(d.salt, 'base64').length >= 16 && Buffer.from(d.iv, 'base64').length === 12, 'PBKDF2 at least 600,000 rounds, 16-byte salt, 12-byte IV');
  const decrypt = (pw) => { const key = crypto.pbkdf2Sync(pw, Buffer.from(d.salt, 'base64'), d.iter, 32, 'sha256'), all = Buffer.from(d.ct, 'base64');
    const c = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(d.iv, 'base64')); c.setAuthTag(all.subarray(-16)); return Buffer.concat([c.update(all.subarray(0, -16)), c.final()]).toString('utf8'); };
  ok(decrypt(PASSWORD) === DECK, 'round trip gives back the deck exactly');
  let threw = false; try { decrypt(PASSWORD + 'x'); } catch (e) { threw = true; }
  ok(threw, 'wrong password fails');

  const committed = fs.readFileSync(path.join(ROOT, 'site', 'investor', 'index.html'), 'utf8');
  const shell = committed.replace(/"ct":"[^"]*"/, '');
  ok(/"ct":"[A-Za-z0-9+/=]{40,}"/.test(committed) && !committed.includes(MARKER) && !/£|valuation|<section/i.test(shell), 'committed page holds ciphertext only, no plaintext markers');
  ok(/<meta name="robots" content="noindex,nofollow">/.test(committed), 'committed page is noindex, nofollow');
  ok(!/https?:\/\/|src="\/\//.test(shell), 'committed page names no outside host');

  const DIST = path.join(tmp, 'dist');
  const b0 = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: DIST }, encoding: 'utf8' });
  ok(b0.status === 0, 'site builds' + (b0.status ? ' ' + b0.stderr : ''));
  const L = path.join(DIST, 'landing');
  ok(fs.existsSync(path.join(L, 'investor.html')) && ['syne-var.woff2', 'dm-sans-var.woff2', 'share-tech-mono-400.woff2'].every((f) => fs.existsSync(path.join(L, 'fonts', f))), 'page and its fonts are published on vault-it.co');
  ok(!/investor/.test(fs.readFileSync(path.join(L, 'sitemap.xml'), 'utf8')), 'not in the sitemap');
  const groups = fs.readFileSync(path.join(L, 'robots.txt'), 'utf8').split('\n\n').filter((g) => /User-agent/.test(g));
  ok(groups.length > 1 && groups.every((g) => /Disallow: \/investor\b/.test(g)), 'every robots.txt group disallows /investor');
  ok(!fs.existsSync(path.join(DIST, 'app', 'investor.html')), 'not published on the app address');

  const worker = (await import('file://' + path.join(ROOT, 'worker', 'index.mjs'))).default;
  const TYPES = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2' };
  const env = { ASSETS: { fetch: async (req) => { const f = path.join(DIST, new URL(req.url).pathname); return fs.existsSync(f) && fs.statSync(f).isFile() ? new Response(fs.readFileSync(f), { headers: { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' } }) : new Response('no', { status: 404 }); } } };
  const head = await worker.fetch(new Request('https://vault-it.co/investor'), env);
  ok(head.status === 200 && /noindex/.test(head.headers.get('X-Robots-Tag') || '') && head.headers.get('Cache-Control') === 'no-cache', 'vault-it.co/investor serves it with X-Robots-Tag noindex, not cached stale');
  ok((await worker.fetch(new Request('https://preview.workers.dev/investor'), env)).status === 200, 'preview link serves it too');

  // browser: the page from the tool, at the real address
  const b = await chromium.launch(), page = await b.newPage(), errs = [], hosts = new Set();
  page.on('pageerror', (e) => errs.push(e.message));
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url()); hosts.add(u.host);
    if (u.pathname === '/investor') return route.fulfill({ contentType: 'text/html; charset=utf-8', headers: Object.fromEntries(head.headers), body: html });
    const res = await worker.fetch(new Request(u.href), env); route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
  });
  await page.goto('https://vault-it.co/investor');
  ok(!(await page.content()).includes(MARKER), 'nothing readable before the password');
  await page.fill('#pw', 'not-the-password-at-all'); await page.click('#go');
  await page.waitForFunction(() => document.getElementById('msg').textContent.length > 0, null, { timeout: 30000 });
  ok(/did not open the deck/.test(await page.textContent('#msg')) && await page.isEnabled('#go'), 'wrong password shows a calm error and can be retried');
  await page.fill('#pw', PASSWORD); await page.click('#go');
  await page.waitForSelector('#s', { timeout: 30000 });
  ok((await page.textContent('#s')).includes(MARKER + ' café') && await page.getAttribute('body', 'data-ran') === 'yes', 'right password renders the deck and runs its scripts');
  ok(errs.length === 0, 'no page errors ' + errs.join('; '));
  ok([...hosts].join() === 'vault-it.co', 'no outside hosts: ' + [...hosts].join());
  await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e.stack); process.exit(1); });
