// vault-it.co/pitch-Alternate: the Vault-It Alternate deck (owner, 2 Dec 2026), the pre-seed story in sixteen short slides.
// Served through the real Worker routing from the real build. Checks: sixteen slides in order, the FCA line on every slide, no em dashes, pounds only,
// brand fonts, nothing under 28 px on the slide canvas (footers excepted), the tagline fills, figures the Matt deck already carries, PDF linked, phone view = PDF layout scaled.
require('./lib/vi');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), { pathToFileURL } = require('url');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(__dirname, '..'), DIST = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vaultit-pitch-alt-'));
const SRC = path.join(ROOT, 'site/pitch-eligent/alternate.html');
const IDS = ['cover', 'intro', 'problem', 'solution', 'product', 'team', 'vision', 'market', 'model', 'start', 'traction', 'competition', 'advantage', 'timeline', 'buys', 'ask', 'close'];
(async () => {
  cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: DIST }, stdio: ['ignore', 'ignore', 'inherit'] });
  require('../tools/pitch_files').addDecks(DIST);   // not published since 1 Jan 2027 (test_site checks); added here so the deck itself stays tested
  const L = (f) => path.join(DIST, 'landing', f);
  ok(fs.existsSync(L('pitch-Alternate.html')) && fs.existsSync(L('pitch-alternate.html')), 'the build publishes pitch-Alternate.html and its lower-case alias');
  ok(fs.existsSync(L('pitch/Vault-It-alternate-deck-Dec-2026.pdf')), 'the PDF copy is there');
  const html = fs.readFileSync(SRC, 'utf8');
  ok(/<title>Vault-It Alternate deck<\/title>/.test(html), 'the deck is named Vault-It Alternate deck');
  ok(!/—/.test(html), 'no em dashes');
  ok(!/\bAUD\b|\$/.test(html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, '')), 'pounds only');
  if (fails) { console.log('FAILURES ' + fails); process.exit(1); }
  const { route } = await import(pathToFileURL(path.join(ROOT, 'worker', 'index.mjs')).href);
  const TYPES = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };
  const misses = [];
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); const r = route('vault-it.co', u.pathname); const f = r.file && path.join(DIST, r.file);
    if (!f || !fs.existsSync(f)) { misses.push(u.pathname); res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  }).listen(0);
  const BASE = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch();
  const open = async (w, h, p_) => { const ctx = await b.newContext({ viewport: { width: w, height: h } }); const page = await ctx.newPage(); page.errs = []; page.on('pageerror', (e) => page.errs.push(e.message)); await page.goto(BASE + (p_ || '/pitch-Alternate'), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400); return page; };
  let p = await open(1280, 800);
  const ids = await p.evaluate(() => [...document.querySelectorAll('.frame > section')].map((s) => s.id));
  ok(JSON.stringify(ids) === JSON.stringify(IDS), 'seventeen slides in order: ' + ids.join(', '));
  ok((await p.locator('.foot', { hasText: 'NOT REGULATED BY THE FCA. NOT FINANCIAL ADVICE.' }).count()) === 17, 'the FCA line is on every slide');
  const small = await p.evaluate(() => { const o = []; document.querySelectorAll('section *').forEach((e) => { if (e.closest('.foot') || e.closest('svg')) return; if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 27.9) o.push(e.textContent.slice(0, 30)); }); return o; });
  ok(small.length === 0, 'nothing under 28 px on the slide canvas ' + small.slice(0, 3).join('|'));
  const over = await p.evaluate(() => { const o = []; document.querySelectorAll('.frame').forEach((f) => { const s = f.querySelector('section'), sr = s.getBoundingClientRect(), k = sr.width / 1920; s.querySelectorAll('*').forEach((e) => { if (e.closest('.foot') || e.tagName === 'VIDEO' || e.closest('.demo') || e.closest('.screen')) return; const r = e.getBoundingClientRect(); if (r.height && (r.bottom > sr.bottom - 80 * k || r.right > sr.right + 1)) o.push(s.id + ':' + e.tagName); }); }); return o.filter((x) => !/^cover:DIV$/.test(x)); });
  ok(over.length === 0, 'nothing runs into the footer or off the slide ' + over.slice(0, 3).join('|'));
  const fonts = await p.evaluate(() => ({ h2: getComputedStyle(document.querySelector('section h2')).fontFamily, fig: getComputedStyle(document.querySelector('.fig')).fontFamily, wm: getComputedStyle(document.querySelector('.wm')).fontFamily }));
  ok(/Chakra Petch/.test(fonts.h2) && /Chakra Petch Figures/.test(fonts.fig) && /Syne/.test(fonts.wm), 'Chakra Petch headings, Figures on numbers, Syne on the wordmark');
  const tag = await p.evaluate(() => { const s = (c) => getComputedStyle(document.querySelector('#cover .' + c)).color; return [s('t-red'), s('t-your'), s('t-home')]; });
  ok(tag[0] === 'rgb(200, 32, 42)' && tag[1] === 'rgb(68, 192, 185)' && tag[2] === 'rgb(232, 197, 106)', 'the tagline is red, teal, gold');
  const bg = await p.evaluate(() => ['intro', 'solution', 'market', 'ask'].map((i) => getComputedStyle(document.getElementById(i)).backgroundColor));
  ok(bg.every((c) => c === 'rgb(255, 255, 255)'), 'content slides are on a white background (owner, 2 Dec 2026: white background, like the ElevenLabs deck): ' + bg.join(' | '));
  const text = await p.evaluate(() => document.body.innerText);
  for (const f of ['£150,000', '£100,000', '£16,874', 'Aug 2035', 'Aug 2034', '8.4m', '2.7m', '£5.99', '£118,270', '£429,814', '£149,822', 'To be confirmed', '22 Feb 2027', 'two customers on paid plans', 'nobody charged', 'MVP v0.96 live', 'ISO 27001 audit-ready target']) ok(text.toLowerCase().includes(f.toLowerCase()), 'carries ' + f);
  ok(/15\s*accounts/.test(text) && />15</.test(html) && />11</.test(html) && /8 confirmed/.test(text) && /COUNTED 7 DEC 2026/i.test(text) && /Forecast being re-run for this raise/.test(text) && /equity to be negotiated, when funded/.test(text) && !/36-month/.test(text), 'counts 15, 11, 11 (8 confirmed), dated 7 Dec; forecast and hire reworded');
  ok(/Cobble Accountants/.test(text) && text.replace(/\s+/g, ' ').includes('Raising £250,000 in ordinary shares under SEIS in two parts: £150,000 lead investment at first close and £100,000 from a second investor, with a minimum of £100,000 to proceed. Closing March 2027, subject to SEIS advance assurance. Valuation and equity to be agreed with the lead investor. Not an offer of shares.') && !/seed round|pre-sale|32 months|Bowser|Matt/i.test(text) && /advance assurance/.test(text) && /17616791/.test(text) && /No terms are agreed yet/.test(text), 'the approved ask wording is there');
  { const rows = await p.evaluate(() => [...document.querySelectorAll('#ask .fund')].map((r) => r.innerText.replace(/\s+/g, ' ').trim())); const n = (r) => r.match(/£[\d,]+/g).map((x) => +x.replace(/[£,]/g, '')); const body = rows.filter((r) => !/^ILLUSTRATIVE/.test(r) && !/^Total/.test(r)); const sum = (i) => body.reduce((q, r) => q + n(r)[i], 0);
    ok(body.length === 7 && sum(0) === 100000 && sum(1) === 150000 && sum(2) === 250000 && /Runway reserve £10,000 £23,000/.test(rows.join(' | ')) && /FCA pathway and partner readiness £8,000 £15,000/.test(rows.join(' | ')) && !/salar|people|chief engineer/i.test(rows.join(' | ')), 'use of funds adds up in both columns: ' + rows.join(' | ')); }
  ok(/<a class="li" href="https:\/\/www\.linkedin\.com\/in\/ptlivedesign\/" rel="noopener" aria-label="Pete Thickett on LinkedIn">/.test(html) && /<span class="pr">www\.linkedin\.com\/in\/ptlivedesign<\/span>/.test(html), 'the founder has a LinkedIn icon link, with the full address printed in the PDF');
  ok(!/Oct 2027|ISO 27001 certification|at least 32/i.test(text), 'no stale ISO date or "at least 32"');
  ok(await p.evaluate(() => !!document.querySelector('a[download][href$="Vault-It-alternate-deck-Dec-2026.pdf"]')), 'the PDF download link is there');
  ok(p.errs.length === 0, 'no script errors');
  p = await open(390, 844, '/pitch-alternate');
  const ph = await p.evaluate(() => ({ w: document.querySelector('#cover').offsetWidth, s: document.documentElement.scrollWidth, iw: innerWidth }));
  ok(ph.w === 1920 && ph.s <= ph.iw, 'phone: same 1920 canvas scaled, no sideways scroll');
  ok(await p.locator('.rot').isVisible(), 'phone: the turn-your-phone hint shows');
  { await p.click('#present'); await p.waitForTimeout(200); const r1 = await p.evaluate(() => ({ cur: document.querySelectorAll('.frame.cur').length, n: document.getElementById('pm-n').textContent, sx: document.documentElement.scrollWidth <= innerWidth }));
    await p.keyboard.press('ArrowRight'); const n2 = await p.evaluate(() => document.getElementById('pm-n').textContent); await p.keyboard.press('Escape'); const gone = await p.evaluate(() => !document.body.classList.contains('pm'));
    ok(r1.cur === 1 && /^1 \/ 17$/.test(r1.n) && n2 === '2 / 17' && r1.sx && gone, 'Present button: one slide at a time, next with the arrow key, Esc closes, no sideways scroll at 390 px: ' + JSON.stringify(r1) + ' ' + n2); }
  ok(misses.filter((m) => !/favicon/.test(m)).length === 0, 'no missing files ' + misses.join(','));
  await b.close(); srv.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
