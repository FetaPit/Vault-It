// vault-it.co/<unlisted 12-character path>: the encrypted private deck (tools/encrypt_deck.js, docs/DECK_PRIVATE.md). Placeholder deck and throwaway
// password only. Round trip in a real browser through the real Worker routing, wrong password, no plaintext in the committed page,
// noindex, robots disallow, not in the sitemap, no outside hosts.
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const SLUG = 'n2qqwgenk52t', CONFIDENTIAL = 'Confidential. Shared under a non-disclosure agreement. Please do not forward or copy.';
const PASSWORD = 'throwaway-test-password-only', MARKER = 'PLAINTEXT-MARKER-7f3a';
const DECK = '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>Test deck</title></head><body><script>document.addEventListener("keydown",()=>{window.deckKeys=(window.deckKeys||0)+1})</script><section id="s" style="height:100vh">' + MARKER + ' café</section><section id="s2" style="height:100vh">two</section><section id="s3" style="height:100vh">three</section><script>const form=1;document.body.dataset.ran="yes";document.body.dataset.q=location.search</script></body></html>';
const TOOL = path.join(ROOT, 'tools', 'encrypt_deck.js'), ASK = path.join(ROOT, 'tools', 'encrypt_deck.sh');
const { withNotice, NOTICE } = require(TOOL);
const PASSWORD_B = 'second throwaway reader words', LABEL_A = 'Test Reader A', LABEL_B = 'Test Reader Bé';
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^DECK_/.test(k)));
const readers = (list) => Object.assign({}, ...list.map(([l, p], i) => ({ ['DECK_LABEL_' + (i + 1)]: l, ['DECK_PASSWORD_' + (i + 1)]: p })));
const run = (args, list) => cp.spawnSync(process.execPath, [TOOL, ...args], { env: { ...clean, ...readers(list) }, encoding: 'utf8' });
const two = [[LABEL_A, PASSWORD], [LABEL_B, PASSWORD_B]];

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-'));
  const src = path.join(tmp, 'deck.html'), out = path.join(tmp, 'page.html'); fs.writeFileSync(src, DECK);
  const r = run([src, '--out', out], two);
  ok(r.status === 0, 'tool encrypts the deck' + (r.status ? ' ' + r.stderr : ''));
  ok(![PASSWORD, PASSWORD_B, LABEL_A, LABEL_B].some((x) => (r.stdout + r.stderr).includes(x)), 'tool never prints a password or a name');
  ok(run([src, '--out', out + '.x'], [[LABEL_A, 'short']]).status !== 0 && !fs.existsSync(out + '.x'), 'short password refused');
  ok(run([src, '--out', out + '.x'], []).status !== 0 && run([src, '--out', out + '.x'], [['', PASSWORD]]).status !== 0 && !fs.existsSync(out + '.x'), 'no readers, or a reader with no name, refused');
  ok(run([src, '--out', out + '.x'], [[LABEL_A, PASSWORD], [LABEL_B, PASSWORD]]).status !== 0 && !fs.existsSync(out + '.x'), 'two readers cannot share a password');
  const weak = run([src, '--out', out + '.w'], [[LABEL_A, 'onelongword12']]);
  ok(weak.status === 0 && /weak/i.test(weak.stderr) && !weak.stderr.includes('onelongword12') && !/weak/i.test(r.stderr), 'a password under 4 words and 16 characters is warned about, not printed');
  const inRepo = path.join(ROOT, 'deck-plain-test.html');
  try { fs.writeFileSync(inRepo, DECK); ok(run([inRepo, '--out', out + '.y'], two).status !== 0 && !fs.existsSync(out + '.y'), 'plaintext inside the repo refused'); }
  finally { fs.rmSync(inRepo, { force: true }); }

  const html = fs.readFileSync(out, 'utf8');
  const d = JSON.parse(html.match(/id="deck-data" type="application\/json">([^<]+)</)[1]);
  const b64 = (x) => Buffer.from(x, 'base64');
  const gcm = (key, iv, data) => { const c = crypto.createDecipheriv('aes-256-gcm', key, b64(iv)), all = b64(data); c.setAuthTag(all.subarray(-16)); return Buffer.concat([c.update(all.subarray(0, -16)), c.final()]); };
  ok(d.iter >= 600000 && d.slots.length === 2 && new Set(d.slots.map((x) => x.salt)).size === 2 && d.slots.every((x) => b64(x.salt).length >= 16 && b64(x.iv).length === 12) && b64(d.iv).length === 12, 'one slot per reader, PBKDF2 at least 600,000 rounds, own salt and IV each');
  ok(new Set(d.slots.map((x) => x.ct.length)).size === 1, 'slots are all the same size, so a name length does not show');
  const open = (pw) => { for (const x of d.slots) { try { const who = JSON.parse(gcm(crypto.pbkdf2Sync(pw, b64(x.salt), d.iter, 32, 'sha256'), x.iv, x.ct)); return { who, deck: gcm(b64(who.k), d.iv, d.ct).toString('utf8') }; } catch (e) { /* not this slot */ } } return null; };
  const A = open(PASSWORD), B = open(PASSWORD_B);
  ok(A && B && A.who.l === LABEL_A && B.who.l === LABEL_B && /^\d{1,2} \w{3,4} \d{4}$/.test(A.who.d), 'each password opens its own slot with that reader name and a date');
  ok(A.deck === withNotice(DECK) && B.deck === A.deck && A.deck.includes(MARKER) && NOTICE.body.every((x) => A.deck.includes(x)), 'both get the deck back with the notice inside the encrypted payload');
  ok(open(PASSWORD + 'x') === null, 'wrong password fails');
  ok(!html.includes('Test Reader') && !A.deck.includes('Test Reader'), 'no reader name is readable in the page, or baked into the deck');
  ok(!html.includes(NOTICE.body[1].slice(0, 40)), 'the notice is not readable on the password page');
  const asked = cp.spawnSync('bash', [ASK, src, '--out', out + '.sh'], { env: clean, encoding: 'utf8', input: [LABEL_A, PASSWORD, PASSWORD, LABEL_B, 'typo ' + PASSWORD_B, PASSWORD_B, LABEL_B, PASSWORD_B, PASSWORD_B, '', ''].join('\n') });
  ok(asked.status === 0 && JSON.parse(fs.readFileSync(out + '.sh', 'utf8').match(/application\/json">([^<]+)</)[1]).slots.length === 2 && !(asked.stdout + asked.stderr).includes(PASSWORD), 'encrypt_deck.sh asks for each reader, rejects a mistyped password and prints none');
  fs.writeFileSync(src + '.nobody', '<!doctype html><p>x</p>');
  ok(run([src + '.nobody', '--out', out + '.z'], two).status !== 0 && !fs.existsSync(out + '.z'), 'a deck with no body tag is refused, so the notice can never be left out');

  const committed = fs.readFileSync(path.join(ROOT, 'site', 'investor', 'index.html'), 'utf8');
  const shell = committed.replace(/"ct":"[^"]*"/g, '');
  ok(/"ct":"[A-Za-z0-9+/=]{40,}"/.test(committed) && !committed.includes(MARKER) && !/£|valuation|<section/i.test(shell), 'committed page holds ciphertext only, no plaintext markers');
  ok(/<meta name="robots" content="noindex,nofollow">/.test(committed), 'committed page is noindex, nofollow');
  ok(committed.includes(CONFIDENTIAL), 'password screen carries the confidentiality line');
  ok(!/https?:\/\/|src="\/\//.test(shell), 'committed page names no outside host');

  const DIST = path.join(tmp, 'dist');
  const b0 = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: DIST }, encoding: 'utf8' });
  ok(b0.status === 0, 'site builds' + (b0.status ? ' ' + b0.stderr : ''));
  const L = path.join(DIST, 'landing');
  ok(fs.existsSync(path.join(L, SLUG + '.html')) && ['syne-var.woff2', 'dm-sans-var.woff2', 'share-tech-mono-400.woff2'].every((f) => fs.existsSync(path.join(L, 'fonts', f))), 'page and its fonts are published on vault-it.co');
  ok(/^[a-z0-9]{12}$/.test(SLUG) && !fs.existsSync(path.join(L, 'investor.html')), 'unlisted 12-character path, no guessable /investor page');
  const all = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? all(path.join(d, e.name)) : [path.join(d, e.name)]);
  const linking = all(DIST).filter((f) => /\.(html|xml|txt|js|webmanifest|json)$/.test(f) && !['robots.txt', SLUG + '.html'].includes(path.basename(f)) && fs.readFileSync(f, 'utf8').includes(SLUG));
  ok(linking.length === 0, 'no public page, sitemap or script links to it ' + linking.join(' '));
  const groups = fs.readFileSync(path.join(L, 'robots.txt'), 'utf8').split('\n\n').filter((g) => /User-agent/.test(g));
  ok(groups.length > 1 && groups.every((g) => new RegExp('^Disallow: /' + SLUG + '$', 'm').test(g)), 'every robots.txt group disallows it');
  ok(!fs.existsSync(path.join(DIST, 'app', SLUG + '.html')), 'not published on the app address');

  const worker = (await import('file://' + path.join(ROOT, 'worker', 'index.mjs'))).default;
  const TYPES = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2' };
  const env = { ASSETS: { fetch: async (req) => { const f = path.join(DIST, new URL(req.url).pathname); return fs.existsSync(f) && fs.statSync(f).isFile() ? new Response(fs.readFileSync(f), { headers: { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' } }) : new Response('no', { status: 404 }); } } };
  const head = await worker.fetch(new Request('https://vault-it.co/' + SLUG), env);
  ok(head.status === 200 && /noindex/.test(head.headers.get('X-Robots-Tag') || '') && head.headers.get('Cache-Control') === 'no-cache', 'vault-it.co/<path> serves it with X-Robots-Tag noindex, not cached stale');
  ok((await worker.fetch(new Request('https://preview.workers.dev/' + SLUG), env)).status === 200, 'preview link serves it too');

  // browser: the page from the tool, at the real address
  const b = await chromium.launch(), page = await b.newPage(), errs = [], hosts = new Set();
  page.on('pageerror', (e) => errs.push(e.message));
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url()); hosts.add(u.host);
    if (u.pathname === '/' + SLUG) return route.fulfill({ contentType: 'text/html; charset=utf-8', headers: Object.fromEntries(head.headers), body: html });
    const res = await worker.fetch(new Request(u.href), env); route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
  });
  await page.goto('https://vault-it.co/' + SLUG + '?present');
  ok(!(await page.content()).includes(MARKER), 'nothing readable before the password');
  await page.fill('#pw', 'not-the-password-at-all'); await page.click('#go');
  await page.waitForFunction(() => document.getElementById('msg').textContent.length > 0, null, { timeout: 60000 });
  ok(/did not open the deck/.test(await page.textContent('#msg')) && await page.isEnabled('#go'), 'wrong password shows a calm error and can be retried');
  ok(await page.locator('#vi-notice').count() === 0 && await page.locator('vi-mark').count() === 0, 'wrong password never shows the notice or a watermark');
  ok(!(await page.content()).includes('Test Reader'), 'no name before the right password');
  ok(await page.locator('vi-mark').count() === 0, 'no watermark before decrypt');
  await page.fill('#pw', PASSWORD); await page.click('#go');
  await page.waitForSelector('#vi-notice', { timeout: 30000 });
  await page.waitForSelector('#s', { state: 'attached' });
  ok(await page.locator('vi-mark').count() === 0, 'no watermark until the notice is accepted');
  ok(await page.isVisible('#vi-notice') && !(await page.isVisible('#s')), 'notice shows after decrypt and the deck is not visible before it is accepted');
  ok(await page.evaluate(() => document.activeElement && document.activeElement.textContent) === 'I understand and agree', 'focus is on the button');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('Escape');
  ok(!(await page.evaluate(() => window.deckKeys)) && !(await page.isVisible('#s')), 'deck keys do nothing behind the notice');
  await page.keyboard.press('Enter');
  ok(await page.isVisible('#s') && await page.locator('#vi-notice').count() === 0, 'Enter accepts and reveals the deck');
  await page.keyboard.press('ArrowRight');
  ok(await page.evaluate(() => window.deckKeys) === 1, 'deck keys work afterwards');
  const wm = () => page.evaluate(() => { const h = document.querySelector('vi-mark'), r = h.shadowRoot, line = r.querySelector('.line'), box = h.getBoundingClientRect(), l = line.getBoundingClientRect(), tile = r.querySelector('svg'), cs = getComputedStyle(line);
    return { text: line.textContent, tile: tile.textContent, size: cs.fontSize, opacity: +cs.opacity, faint: +getComputedStyle(tile).opacity, events: getComputedStyle(h).pointerEvents, select: cs.userSelect, position: getComputedStyle(h).position,
      covers: box.width >= innerWidth - 1 && box.height >= innerHeight - 1, inView: l.left >= 0 && l.bottom <= innerHeight && l.right <= innerWidth, visible: cs.visibility === 'visible' && getComputedStyle(h).display !== 'none', under: document.elementFromPoint(l.left + 2, l.top + 2) !== h,
      wide: document.documentElement.scrollWidth > innerWidth }; });
  let w = await wm();
  ok(new RegExp('^Confidential · ' + LABEL_A + ' · \\d{1,2} \\w{3,4} \\d{4}$').test(w.text) && w.tile.includes(w.text) && !w.text.includes(LABEL_B), 'watermark shows the reader of that password: ' + w.text);
  ok(w.size === '10px' && w.opacity >= 0.12 && w.opacity <= 0.18 && w.faint >= 0.05 && w.faint <= 0.07, 'corner line 10px at 12 to 18 per cent, tile at 5 to 7 per cent');
  ok(w.position === 'fixed' && w.events === 'none' && w.select === 'none' && w.under && !w.wide, 'fixed, clicks pass through, not selectable, no sideways scroll');
  let every = true; for (const id of ['#s', '#s2', '#s3']) { await page.locator(id).scrollIntoViewIfNeeded(); const x = await wm(); every = every && x.covers && x.inView && x.visible; }
  ok(every, 'watermark is on every slide');
  await page.emulateMedia({ media: 'print' }); w = await wm(); ok(w.visible && w.position === 'fixed', 'watermark stays when printed'); await page.emulateMedia({ media: 'screen' });
  ok((await page.textContent('#s')).includes(MARKER + ' café') && await page.getAttribute('body', 'data-ran') === 'yes', 'right password renders the deck and runs its scripts');
  ok(await page.getAttribute('body', 'data-q') === '?present', 'the ?present presenter switch survives the password step');
  await page.reload(); await page.fill('#pw', PASSWORD_B); await page.click('#go'); await page.waitForSelector('#vi-notice', { timeout: 30000 });
  ok(await page.isVisible('#vi-notice'), 'the notice appears every time the page is opened');
  await page.click('#vi-notice button');
  ok(await page.isVisible('#s'), 'clicking the button reveals the deck');
  ok((await page.textContent('vi-mark .line')).includes(LABEL_B) && await page.locator('vi-mark').count() === 1, 'the other password shows the other name');
  ok(errs.length === 0, 'no page errors ' + errs.join('; '));
  ok([...hosts].join() === 'vault-it.co', 'no outside hosts: ' + [...hosts].join());
  await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e.stack); process.exit(1); });
