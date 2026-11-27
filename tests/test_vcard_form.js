// vault-it.co/digital-business-card: PT Live Design's one-page "virtual business card" enquiry form.
// Built with the real build and served through the real Worker routing. The endpoint is stubbed in the browser, so nothing is sent anywhere.
// Checks: it serves, it is a PT Live Design page (no Vault-It marks, no prices, no FCA wording), validation, the exact payload, success, every failure
// path keeps what was typed and offers the mailto fallback, the honeypot, labels, type size, tap targets, no sideways scroll, reduced motion, no outside hosts.
require('./lib/vi');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), { pathToFileURL } = require('url');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(__dirname, '..'), DIST = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vaultit-vcard-'));
const ENDPOINT = 'https://legpubblzgknxdtvsant.supabase.co/functions/v1/vcard-enquiry';
(async () => {
  cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: DIST }, stdio: ['ignore', 'ignore', 'inherit'] });
  const { route } = await import(pathToFileURL(path.join(ROOT, 'worker', 'index.mjs')).href);
  const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png' };
  const srv = http.createServer((req, res) => {
    const r = route('vault-it.co', new URL(req.url, 'http://x').pathname); const f = r.file && path.join(DIST, r.file);
    if (!f || !fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  }).listen(0);
  const BASE = 'http://127.0.0.1:' + srv.address().port;
  const get = (u) => new Promise((r) => http.get(BASE + u, (x) => { const c = []; x.on('data', (d) => c.push(d)); x.on('end', () => r({ s: x.statusCode, b: Buffer.concat(c) })); }));
  const page = await get('/digital-business-card'); const html = page.b.toString();
  ok(page.s === 200, '/digital-business-card is served');
  ok((await get('/digital-business-card/')).s === 200, 'with a trailing slash too');
  ok(/<html lang="en-GB"/.test(html) && /<title>[^<]*PT Live Design/.test(html), 'British English page titled for PT Live Design');
  ok(!/—/.test(html), 'no em dashes');
  ok(!/vault[·.\-]?it|FCA|regulated|financial advice|£|\$\d|per month|\/month/i.test(html.replace(/<meta name="vcard-endpoint"[^>]*>/, '')), 'a PT Live Design page: no Vault-It marks, no FCA wording, no prices');
  ok(/pete@ptlive\.design/.test(html), 'the fallback address is on the page');
  ok(/Would you like a virtual business card for your business\?/.test(html), 'it carries the question the card button asks');
  const srcs = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]).filter((u) => !/^(data:|mailto:|https:\/\/fonts\.g)/.test(u));
  ok(srcs.length === 0, 'no relative files to carry: the same page works at vault-it.co and when uploaded to ptlive.design ' + JSON.stringify(srcs));
  ok(/<meta name="vcard-endpoint" content="https:\/\/legpubblzgknxdtvsant\.supabase\.co\/functions\/v1\/vcard-enquiry">/.test(html), 'the endpoint is one meta tag, so the ptlive.design copy can change it');
  const chris = fs.readFileSync(path.join(ROOT, 'site/chrisbowser/index.html'), 'utf8');
  ok(/href="https:\/\/ptlive\.design\/digital-business-card"/.test(chris), 'the Get yours button still points at ptlive.design/digital-business-card (owner to repoint if hosted on Vault-It first)');

  const b = await chromium.launch();
  const open = async (w, h, opts = {}, stub) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, ...opts }); const p = await ctx.newPage(); p.errs = []; p.hosts = new Set(); p.posts = [];
    p.on('pageerror', (e) => p.errs.push(e.message));
    p.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== '127.0.0.1') p.hosts.add(u.hostname); });
    await ctx.route('**/*', (r) => { const u = r.request().url();
      if (u === ENDPOINT || u.startsWith(ENDPOINT + '?')) { p.posts.push(r.request().postDataJSON ? r.request().postDataJSON() : null); const s = stub || { status: 200, body: { ok: true } };
        if (s.abort) return r.abort(); return r.fulfill({ status: s.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(s.body) }); }
      if (/fonts\.(googleapis|gstatic)\.com/.test(u)) return r.fulfill({ status: 200, contentType: u.includes('css') ? 'text/css' : 'font/woff2', body: '' });
      return r.continue(); });
    await p.goto(BASE + '/digital-business-card', { waitUntil: 'load' }); await p.waitForTimeout(250); return p;
  };
  const fill = async (p, o = {}) => {
    const v = { name: 'Sam Carter', email: 'sam@example.com', business: 'Carter & Sons', website: 'carter.example', phone: '07700 900123', purpose: 'Links to WhatsApp and LinkedIn', notes: 'No rush', ...o };
    for (const [k, val] of Object.entries(v)) if (val !== null) await p.fill('#vc-' + k, val);
    if (o.consent !== false) await p.check('#vc-consent');
  };

  // layout at both sizes
  for (const [w, h] of [[390, 844], [1100, 900]]) {
    const p = await open(w, h);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.body.scrollWidth <= innerWidth + 1), `${w}px: no sideways scroll`);
    const small = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && parseFloat(getComputedStyle(e).fontSize) < 10.5).map((e) => e.tagName + '.' + e.className));
    ok(small.length === 0, `${w}px: all text at least 10.5px ` + JSON.stringify(small));
    const ctl = await p.evaluate(() => [...document.querySelectorAll('input:not(#vc-hp):not([type=checkbox]),textarea')].map((e) => parseFloat(getComputedStyle(e).fontSize)));
    ok(ctl.length >= 6 && ctl.every((s) => s >= 16), `${w}px: fields are 16px or more (no phone zoom)`);
    const sub = await p.locator('#vc-submit').boundingBox(); ok(sub && sub.height >= 44, `${w}px: the send button is a 44px target`);
    ok(await p.evaluate(() => [...document.querySelectorAll('#vc-form input:not(#vc-hp),#vc-form textarea')].every((e) => e.labels && e.labels.length >= 1)), `${w}px: every field has a real label`);
    ok(p.errs.length === 0, `${w}px: no page errors ` + p.errs.join(' | '));
    await p.context().close();
  }

  // honeypot is out of sight and out of the keyboard path
  { const p = await open(390, 844);
    ok(await p.evaluate(() => { const e = document.getElementById('vc-hp'); const r = e.getBoundingClientRect(); const w = e.closest('[aria-hidden=true]'); return e.tabIndex === -1 && !!w && (r.width <= 1 || r.height <= 1 || r.right < 0 || r.left > innerWidth + 50 || getComputedStyle(w).position === 'absolute'); }), 'the honeypot is hidden from people and the tab key');
    // empty submit: errors shown, nothing sent
    await p.click('#vc-submit'); await p.waitForTimeout(200);
    ok(p.posts.length === 0, 'an empty form sends nothing');
    ok(await p.evaluate(() => ['vc-name', 'vc-email', 'vc-business', 'vc-consent'].every((id) => document.getElementById(id).getAttribute('aria-invalid') === 'true')), 'required fields are marked invalid');
    ok(await p.evaluate(() => document.querySelectorAll('[id$="-e"]:not(:empty)').length >= 3), 'each shows a message in words');
    await p.fill('#vc-email', 'nope'); await p.fill('#vc-name', 'S'); await p.fill('#vc-business', 'B'); await p.check('#vc-consent'); await p.click('#vc-submit'); await p.waitForTimeout(150);
    ok(p.posts.length === 0 && await p.evaluate(() => document.getElementById('vc-email').getAttribute('aria-invalid') === 'true'), 'a bad email address is caught before sending');
    await p.context().close(); }

  // success: exact payload
  { const p = await open(390, 844);
    await fill(p); await p.check('#vc-x-qr'); await p.check('#vc-x-nfc'); await p.click('#vc-submit');
    await p.waitForSelector('#vc-done:not([hidden])', { timeout: 3000 }).catch(() => {});
    const d = p.posts[0] || {};
    ok(p.posts.length === 1, 'one request is made, to the configured endpoint');
    ok(d.name === 'Sam Carter' && d.email === 'sam@example.com' && d.business === 'Carter & Sons' && d.phone === '07700 900123' && /WhatsApp and LinkedIn/.test(d.purpose) && d.notes === 'No rush', 'the payload carries what was typed');
    ok(/carter\.example/.test(d.website || '') && /^https?:\/\//.test(d.website || ''), 'a website typed without https:// is tidied to a full address');
    ok(JSON.stringify([...(d.extras || [])].sort()) === JSON.stringify(['nfc', 'qr']) && d.consent === true && d.company_site === '', 'extras by id, consent true, honeypot empty');
    ok(await p.locator('#vc-done').isVisible() && !(await p.locator('#vc-form').isVisible()), 'the thank-you replaces the form');
    ok(/Thank you/.test(await p.locator('#vc-done').innerText()) && !/\b(hours?|days?|weeks?|within)\b/i.test(await p.locator('#vc-done').innerText()), 'it thanks them and promises no timing');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.closest('#vc-done') !== null), 'focus moves to the thank-you for screen readers');
    // round 40: more on brand: the PT Live logo top right, a faint grid and schematic drawing behind, and the footer of the Vault-It site without the Vault-It name
    { const br = await p.evaluate(() => { const lg = document.querySelector('.vc-head .vc-mark').getBoundingClientRect(), bg = document.querySelector('.vc-bg'), cs = getComputedStyle(bg), vis = [...bg.querySelectorAll('svg')].find((x) => getComputedStyle(x).display !== 'none'), ft = document.querySelector('footer.vc-foot'), card = document.querySelector('.vc').getBoundingClientRect();
        return { right: lg.right, top: lg.top, vw: innerWidth, alt: document.querySelector('.vc-mark').alt, pos: cs.position, pe: cs.pointerEvents, grid: (cs.backgroundImage.match(/linear-gradient/g) || []).length, shapes: vis ? vis.querySelectorAll('path,rect,circle,text').length : 0, op: vis ? parseFloat(getComputedStyle(vis).opacity) : 1, foot: ft ? ft.innerText : '', all: document.body.innerText, cardRight: card.right }; });
      ok(br.alt === 'PT Live Design' && br.top < 70 && br.vw - br.right < 44 && br.right > br.cardRight - 1, 'the PT Live logo is at the top right: right gap ' + (br.vw - br.right).toFixed(0) + 'px, top ' + br.top.toFixed(0));
      ok(br.pos === 'fixed' && br.pe === 'none' && br.grid >= 4 && br.shapes >= 15 && br.op <= 0.3, 'a faint grid and schematic line drawing sit behind the page (fixed, no clicks, ' + br.grid + ' grid layers, ' + br.shapes + ' drawn shapes, opacity ' + br.op + ')');
      ok(/Published by PT Live Design/.test(br.foot) && /Lincoln LN5 7EQ/.test(br.foot) && /pete@ptlive\.design/.test(br.foot) && /© 2026 PT Live Design\. All rights reserved\./.test(br.foot), 'the footer says who publishes it, the address, the contact and the 2026 copyright');
      ok(!/vault/i.test(br.all), 'no Vault-It name anywhere on the page'); }
    ok([...p.hosts].every((h) => /fonts\.(googleapis|gstatic)\.com|legpubblzgknxdtvsant\.supabase\.co/.test(h)), 'only Google Fonts and the one endpoint are contacted ' + [...p.hosts].join(','));
    await p.context().close(); }

  // failures keep the typed answers and offer the mailto
  for (const [label, stub, re] of [['server 502', { status: 502, body: { error: 'send_failed' } }, /did not send/i], ['network down', { abort: true }, /did not send/i], ['rate limited', { status: 429, body: { error: 'rate_limited' } }, /too many/i], ['server refuses a field', { status: 400, body: { error: 'invalid', field: 'email' } }, /./]]) {
    const p = await open(390, 844, {}, stub); await fill(p, { name: 'Zoë O\'Neil' }); await p.check('#vc-x-booking'); await p.click('#vc-submit'); await p.waitForTimeout(500);
    const err = await p.locator('#vc-error').innerText().catch(() => '');
    ok(await p.locator('#vc-error').isVisible() && re.test(err) && /pete@ptlive\.design/.test(err + await p.locator('#vc-mailto').getAttribute('href')), `${label}: a clear message and the address to email instead`);
    ok(await p.inputValue('#vc-name') === 'Zoë O\'Neil' && await p.inputValue('#vc-business') === 'Carter & Sons' && await p.isChecked('#vc-x-booking') && await p.locator('#vc-form').isVisible(), `${label}: nothing they typed is lost`);
    const href = decodeURIComponent(await p.locator('#vc-mailto').getAttribute('href'));
    ok(/^mailto:pete@ptlive\.design\?/.test(href) && /subject=Virtual business card enquiry/.test(href) && /Zoë O'Neil/.test(href) && /Carter & Sons/.test(href), `${label}: the mailto is pre-filled from the form`);
    ok(await p.locator('#vc-submit').isEnabled(), `${label}: they can try again`);
    await p.context().close();
  }
  // no endpoint configured: straight to the fallback, nothing sent
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); let hit = 0; p.posts = [];
    await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(ENDPOINT)) { hit++; return r.abort(); } if (/fonts\.g/.test(u)) return r.fulfill({ status: 200, body: '' }); if (u.endsWith('/digital-business-card')) return r.fulfill({ status: 200, contentType: 'text/html', body: html.replace(/(<meta name="vcard-endpoint" content=")[^"]*(")/, '$1none$2') }); return r.continue(); });
    await p.goto(BASE + '/digital-business-card'); await fill(p); await p.click('#vc-submit'); await p.waitForTimeout(300);
    ok(hit === 0 && await p.locator('#vc-error').isVisible() && /pete@ptlive\.design/.test(await p.locator('#vc-error').innerText()), 'with no endpoint set it sends nothing and shows the address'); await ctx.close(); }

  // honeypot filled by a script: the page still behaves, the field is sent as is for the server to drop
  { const p = await open(390, 844); await fill(p); await p.evaluate(() => { document.getElementById('vc-hp').value = 'bot'; }); await p.click('#vc-submit'); await p.waitForTimeout(300);
    ok(p.posts.length === 1 && p.posts[0].company_site === 'bot', 'a filled honeypot reaches the server, which drops it'); await p.context().close(); }

  // keyboard and focus
  { const p = await open(390, 844); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
    const f = await p.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { tag: e.tagName, outline: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1 || s.boxShadow !== 'none' }; });
    ok(/INPUT|TEXTAREA|A|BUTTON/.test(f.tag) && f.outline, 'keyboard focus is visible'); await p.context().close(); }

  // reduced motion: nothing keeps moving
  { const p = await open(390, 844, { reducedMotion: 'reduce' });
    ok(await p.evaluate(() => [...document.querySelectorAll('*')].every((e) => { const s = getComputedStyle(e); return s.animationName === 'none' || parseFloat(s.animationDuration) <= 0.01 || s.animationPlayState === 'paused'; })), 'reduced motion: no running animations'); await p.context().close(); }

  await b.close(); srv.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
