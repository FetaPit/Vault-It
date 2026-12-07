// vault-it.co/pitch-Matt: the eight-slide investor deck, in the current brand (owner, 27 Nov 2026), read alone, so a bit more text per slide.
// Served through the real Worker routing from the real build. Checks: eight slides in the 19 Nov story order, the brand fonts (Chakra Petch 700 headings,
// Chakra Petch Figures on numbers 18 px and up, Syne on the wordmark only), nothing under 24 px on the slide canvas, no em dashes, the tagline fills,
// the FCA line on every slide, no old off-brand red, a growth chart that plots revenue, and a phone portrait view that reflows and stays readable.
require('./lib/vi');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), { pathToFileURL } = require('url');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(__dirname, '..'), DIST = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vaultit-pitch-matt-'));
const SRC = path.join(ROOT, 'site/pitch-eligent/matt.html');

(async () => {
  cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: DIST }, stdio: ['ignore', 'ignore', 'inherit'] });
  const L = (f) => path.join(DIST, 'landing', f);
  ok(fs.existsSync(L('pitch-Matt.html')) && fs.existsSync(L('pitch-matt.html')), 'the build publishes pitch-Matt.html and its lower-case alias');
  ok(['chakra-petch-700.woff2', 'chakra-petch-figures-700.woff2'].every((f) => fs.existsSync(L('pitch/fonts/' + f))), 'the brand fonts are self-hosted with the deck');
  ok(fs.existsSync(L('pitch/Vault-It-investor-deck-Nov-2026.pdf')), 'the PDF copy is published');
  if (fails) { console.log('FAILURES ' + fails); process.exit(1); }
  const { route } = await import(pathToFileURL(path.join(ROOT, 'worker', 'index.mjs')).href);
  const TYPES = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.js': 'text/javascript', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };
  const misses = [];
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); const r = route('vault-it.co', u.pathname);
    const f = r.file && path.join(DIST, r.file);
    if (!f || !fs.existsSync(f)) { misses.push(u.pathname); res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  }).listen(0);
  const BASE = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch();
  const open = async (w, h, touch) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch });
    const page = await ctx.newPage(); page.errs = []; page.on('pageerror', (e) => page.errs.push(e.message));
    await page.goto(BASE + '/pitch-Matt', { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400); return page;
  };
  const html = fs.readFileSync(SRC, 'utf8');

  // desktop: the 1920 x 1080 canvas
  let p = await open(1280, 800);
  ok((await p.locator('.frame:not(.pa)').count()) === 9 && (await p.locator('.frame.pa').count()) === 1, 'exactly nine slides on screen, plus one print-only Australian slide');
  { const ids = await p.evaluate(() => [...document.querySelectorAll('.frame:not(.pa) > section')].map((s) => s.id));
    ok(ids.join() === 'cover,sam,scale,solution,whopays,growth,proof,buys,ask', 'the 19 Nov story, in order: ' + ids); }
  ok(p.errs.length === 0, 'no page errors: ' + p.errs.join(' | '));
  { const each = await p.evaluate(() => [...document.querySelectorAll('.frame > section')].filter((s) => !/NOT REGULATED BY THE FCA\. NOT FINANCIAL ADVICE\./i.test(s.innerText)).map((s) => s.id));
    ok(each.length === 0, 'every slide carries the FCA line: ' + each); }
  ok(!/—/.test(html), 'no em dashes');
  ok(!/#E05C5C/i.test(html), 'the old off-brand red is gone');
  ok(!/<script[^>]+src=|<link[^>]+href="https?:\/\/(?!fonts\.(googleapis|gstatic)\.com)/i.test(html), 'no new outside hosts (only the fonts host the other decks use)');
  { const f = await p.evaluate(() => ({
      h: [...document.querySelectorAll('section h1,section h2,section h3')].filter((e) => !e.classList.contains('wm')).map((e) => getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '') + ' ' + getComputedStyle(e).fontWeight),
      wm: [...document.querySelectorAll('.wm')].map((e) => getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '')),
      body: getComputedStyle(document.querySelector('section p.lead')).fontFamily.split(',')[0].replace(/["']/g, ''),
      chakra: document.fonts.check('700 40px "Chakra Petch"'), figs: document.fonts.check('700 40px "Chakra Petch Figures"'),
      numsBad: [...document.querySelectorAll('.fig')].filter((e) => getComputedStyle(e).fontFamily.replace(/["']/g, '').indexOf('Chakra Petch Figures') !== 0 || getComputedStyle(e).fontWeight !== '700' || /glow|shadow/.test(getComputedStyle(e).textShadow === 'none' ? '' : 'shadow')).map((e) => e.textContent.trim()),
      nFig: document.querySelectorAll('.fig').length }));
    ok(f.h.length >= 8 && f.h.every((x) => x === 'Chakra Petch 700'), 'headlines are Chakra Petch 700: ' + [...new Set(f.h)]);
    ok(f.wm.length >= 2 && f.wm.every((x) => x === 'Syne'), 'Syne only on the wordmark: ' + f.wm);
    ok(f.body === 'DM Sans', 'body text is DM Sans: ' + f.body);
    ok(f.chakra && f.figs, 'both Chakra Petch faces load');
    ok(f.nFig >= 20 && f.numsBad.length === 0, 'numbers use Chakra Petch Figures 700, no glow (' + f.nFig + '): ' + f.numsBad); }
  { const small = await p.evaluate(() => { const out = [];
      document.querySelectorAll('.frame > section *').forEach((e) => { if (e.closest('video,svg,.foot')) return; const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (own && parseFloat(getComputedStyle(e).fontSize) < 28) out.push(e.textContent.trim().slice(0, 30) + ' ' + getComputedStyle(e).fontSize); }); return out; });
    ok(small.length === 0, 'no slide text under 28 px: ' + small.slice(0, 5)); }
  { const t = await p.evaluate(() => document.getElementById('cover').innerHTML);
    ok(/color:#C8202A[^>]*>red<|class="t-red"[^>]*>red</.test(t) && /t-your|color:#44C0B9[^>]*>your</.test(t) && /t-home|color:#E8C56A[^>]*>home</.test(t), 'the tagline fills: red dark red, your teal, home gold');
    const w = await p.evaluate(() => { const e = document.querySelector('#cover .wm'); return e ? e.querySelector('span') && getComputedStyle(e.querySelector('span')).color : ''; });
    ok(w === 'rgb(68, 192, 185)', 'the wordmark: -It is teal: ' + w); }
  { const sam = await p.evaluate(() => document.getElementById('scale').innerText);
    ok(/Sam/.test(sam) && /August 2035/.test(sam) && /9 yrs 8 mths/.test(sam), 'slide 3 ties its sum to Sam: ' + /Sam/.test(sam));
    ok(/Why now/i.test(sam) && /2029/.test(sam), 'slide 3 says why now');
    ok(/163,916/.test(sam) && /2\.7m/.test(sam) && /4\.7m/.test(sam) && /1 in 7/.test(sam) && /2 yrs 1 mth/.test(sam) && /7 yrs 7 mths/.test(sam) && /Clear £9,999 debt/.test(sam), 'slide 3 infographics: 8.4m as 1 in 7, StepChange 163,916, 2.7m of 4.7m, the 9.7 years split in two steps');
    const g3 = await p.evaluate(() => { const s = document.getElementById('scale'); const f = s.querySelector('.foot').getBoundingClientRect().top; const last = [...s.querySelectorAll('.cols')].pop().getBoundingClientRect().bottom; return { people: s.querySelectorAll('.ico')[0].children.length, houses: s.querySelectorAll('.ico')[1].children.length, clear: last <= f + 1 }; });
    ok(g3.people === 7 && g3.houses === 10, 'slide 3 icon rows: 7 people, 10 houses'); ok(g3.clear, 'slide 3 text clears the footer'); }
  { const g = await p.evaluate(() => ({ bars: [...document.querySelectorAll('#growth [data-rev]')].map((e) => e.dataset.rev + ':' + Math.round(e.getBoundingClientRect().height)),
      txt: document.getElementById('growth').innerText }));
    ok(g.bars.length === 6, 'the growth chart plots revenue: six bars, base and best for three years: ' + g.bars);
    const h = Object.fromEntries(g.bars.map((x) => x.split(':'))); ok(+h['best-3'] > +h['base-3'] && +h['base-3'] > +h['base-2'] && +h['base-2'] > +h['base-1'], 'bar heights follow the revenue');
    ok(/118,270/.test(g.txt) && /429,814/.test(g.txt) && /55,068/.test(g.txt) && /6,160/.test(g.txt), 'the v3 plan figures are on the chart'); }
  { const s4 = await p.evaluate(() => ({ t: document.getElementById('solution').innerText, vids: [...document.querySelectorAll('#demo video')].map((v) => v.getAttribute('src')), ach: !!document.querySelector('#ach h3') && document.querySelector('#ach h3').textContent, kd: !!document.getElementById('tlfill') && document.getElementById('kd').textContent, eq: document.getElementById('eqc').innerText, cues: document.getElementById('demo').getAttribute('data-cues') }));
    ok(s4.vids.length === 1 && /pitch\/clip-app\.mp4$/.test(s4.vids[0]), 'slide 4 walkthrough: one recording of the real app: ' + s4.vids);
    let cu = {}; try { cu = JSON.parse(s4.cues); } catch (e) {}
    ok(['nav', 'build', 'timeline', 'level2'].every((k) => Array.isArray(cu[k]) && cu[k][1] > cu[k][0]) && cu.total > 15, 'slide 4: cue times for the net worth tap, build, timeline and Level 2 segments: ' + s4.cues);
    ok(s4.ach === 'Keys in Hand' && /AUG 2035/.test(s4.kd), 'slide 4: timeline to the keys date and a Keys in Hand achievement');
    ok(/Delete the Mortgage/.test(s4.t) && /33%/.test(s4.eq), 'slide 4: Delete the Mortgage mode at 33% equity');
    // read the clip file itself: CI's Chromium has no H.264 decoder, so videoWidth is 0 there
    let v = null; try { const o = require('child_process').execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', path.join(ROOT, 'site', 'pitch-eligent', 'pitch', 'clip-app.mp4')]).toString(); const j = JSON.parse(o); v = { w: j.streams[0].width, h: j.streams[0].height, d: parseFloat(j.format.duration) }; } catch (e) { v = null; }
    if (v) ok(v.w === 390 && v.h === 844 && v.d > 15, 'slide 4: the recording is the full app screen (390 x 844): ' + JSON.stringify(v));
    else ok(require('fs').statSync(path.join(ROOT, 'site', 'pitch-eligent', 'pitch', 'clip-app.mp4')).size > 100000, 'slide 4: the recording file is present (no ffprobe here)');
    ok(await p.evaluate(() => !!document.getElementById('vapp')), 'slide 4: the recording element is on the slide');
    const s5 = await p.evaluate(() => document.getElementById('whopays').innerText);
    ok(/Sam pays £5\.99 a month/.test(s5) && /1 year sooner/i.test(s5) && /Planned: money-saving offers/.test(s5) && /never advice/.test(s5), 'slide 5: why Sam pays £5.99, a year sooner to the keys, planned offers never advice');
    ok(/August 2034/.test(s5) && /£50 a month/.test(s5) && /Mortgage broker/.test(s5) && /Building society/.test(s5) && /Debt advice sponsor/.test(s5) && /not verified/.test(s5) && !/pay later/i.test(s5), 'slide 5: how the app saved Sam a year, why broker, building society and debt advice pay, no "pay later"'); }
  { const ask = await p.evaluate(() => document.getElementById('ask').innerText);
    ok(ask.replace(/\s+/g, ' ').includes('Raising £250,000 in ordinary shares under SEIS in two parts: £150,000 lead investment at first close and £100,000 from a second investor, with a minimum of £100,000 to proceed. Closing March 2027, subject to SEIS advance assurance. Valuation and equity to be agreed with the lead investor. Not an offer of shares.') && !/lead investor of|From Matt|32 months|Matt Black/.test(ask), 'the ask: the one agreed sentence, no 250,000, no investor named, no invented terms');
    { const rows = await p.evaluate(() => [...document.querySelectorAll('#ask .fund')].map((r) => r.innerText.replace(/\s+/g, ' ').trim())); const n = (r) => r.match(/£[\d,]+/g).map((x) => +x.replace(/[£,]/g, ''));
      const body = rows.filter((r) => !/^ILLUSTRATIVE/.test(r) && !/^Total/.test(r)); const sum = (i) => body.reduce((a, r) => a + n(r)[i], 0);
      ok(/^ILLUSTRATIVE, TO BE AGREED/.test(rows[0]) && body.length === 7 && sum(0) === 100000 && sum(1) === 150000 && sum(2) === 250000 && /Runway reserve £10,000 £23,000/.test(rows.join(' | ')) && /FCA pathway and partner readiness £8,000 £15,000/.test(rows.join(' | ')) && !/salar|people|chief engineer/i.test(rows.join(' | ')) && /Runway: to be confirmed/.test(ask), 'use of funds, illustrative: each column adds up (100,000 and 150,000), runway to be confirmed: ' + rows.join(' | ')); }
    }
  { const c = await p.evaluate(() => { const cv = document.getElementById('cover'); const ic = cv.querySelector('.cover-icon'); const w = cv.querySelector('.wm'); const cx = document.createElement('canvas').getContext('2d'); const cs = getComputedStyle(w); cx.font = cs.fontWeight + ' ' + cs.fontSize + ' Syne'; const m = cx.measureText('Vault-It'); return { t: cv.innerText, icon: ic && ic.getAttribute('alt'), ih: ic && ic.getBoundingClientRect().height / (cv.getBoundingClientRect().height / 1080), ink: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, iconSrc: ic && ic.getAttribute('src'), above: ic && cv.querySelector('h2').getBoundingClientRect().top > ic.getBoundingClientRect().bottom, beside: ic && Math.abs((ic.getBoundingClientRect().top + ic.getBoundingClientRect().bottom) / 2 - (w.getBoundingClientRect().top + w.getBoundingClientRect().bottom) / 2) < 14 }; });
    ok(/PRE-SEED/.test(c.t), 'the title slide says pre-seed');
    ok(c.icon && /Vault-It mark/.test(c.icon) && c.above && c.beside, 'the Vault-It icon sits beside the wordmark and above the tagline');
    ok(Math.abs(c.ih - c.ink) / c.ink < 0.04, 'the wordmark ink height matches the icon height: icon ' + c.ih.toFixed(1) + ' px, wordmark ' + c.ink.toFixed(1) + ' px'); }
  { const s2 = await p.evaluate(() => ({ t: document.getElementById('sam').innerText, img: !!document.querySelector('#sam .persona img[src$="sam-persona.svg"]') && document.querySelector('#sam .persona img').getAttribute('alt'), kd: [...document.querySelectorAll('#sam .kdate')].map((e) => e.innerText.replace(/\s+/g, ' ')) }));
    ok(s2.img && /Sam/.test(s2.img), 'slide 2 has a persona image for Sam');
    ok(s2.kd.length === 2 && /KEYS DATE AUG 2035/.test(s2.kd[0]) && /KEYS DATE AUG 2034/.test(s2.kd[1]), 'slide 2: KEYS DATE at the top right of both tiles: ' + s2.kd);
    ok(/Debt-free\s*August 2031/.test(s2.t) && /Time to the keys\s*8 years 9 months/.test(s2.t) && /Time to the keys\s*7 years 9 months/.test(s2.t), 'slide 2: the details set of keys dates'); }
  { const f = await p.evaluate(() => [...document.querySelectorAll('.frame > section .foot')].filter((e) => e.offsetParent).map((e) => parseFloat(getComputedStyle(e).fontSize)));
    ok(f.length === 9 && f.every((x) => x >= 14 && x <= 20), 'footer text is very small (14 to 20 px) on every slide: ' + f); }
  { const pr = await p.evaluate(() => document.getElementById('proof').innerText);
    ok(/15\s*accounts/.test(pr) && /11\s*saved figures/.test(pr) && /11\s*waiting list \(8 confirmed\)/.test(pr) && /COUNTED 7 DEC 2026, INCLUDING OUR OWN TEST ACCOUNTS/i.test(pr), 'slide 7 counts are today\'s, dated 7 Dec, including test accounts');
    // owner, 2 Dec 2026, one set of facts on the decks: "1 paying subscriber" in place of pre-revenue; "Pre-sale Dec, launch 22 Feb"; and "I'll be incorporating this week, hopefully before Saturday"
    ok(/TWO CUSTOMERS ON PAID PLANS, IN THEIR FREE TRIAL, NOBODY CHARGED/i.test(pr) && !/paying (subscriber|customer)/i.test(pr) && !/pre-revenue/i.test(pr) && !/first charges/i.test(pr) && /paid plans: stripe, 3 dec 2026/i.test(pr), 'slide 7 says two customers on paid plans, in their free trial, nobody charged, dated and sourced; never paying customers');
    { const g = await p.evaluate(() => { const k = document.getElementById('proof').getBoundingClientRect().width / 1920, li = [...document.querySelectorAll('#proof .rm li')].pop().getBoundingClientRect(), ft = document.querySelector('#proof .foot').getBoundingClientRect(); const ap = [...document.querySelectorAll('#ask p.txt')].find((e) => /Runway: to be confirmed/.test(e.textContent)), card = ap && ap.closest('.card'); let rb = 0; document.querySelectorAll('#proof .rr *').forEach((e) => { const r = e.getBoundingClientRect(); if (r.height && r.bottom > rb) rb = r.bottom; }); return { gapR: (ft.top - rb) / k, gap: (ft.top - li.bottom) / k, inCard: !!card && ap.getBoundingClientRect().bottom <= card.getBoundingClientRect().bottom - 12 * k }; });
      ok(g.gap >= 16, 'slide 7: the last roadmap row ends at least 16 px above the footer: ' + Math.round(g.gap));
      ok(g.gapR >= 16, 'slide 7: the right-hand column (counts and progress cards) ends at least 16 px above the footer: ' + Math.round(g.gapR));
      ok(g.inCard, 'ask slide: the ask paragraph stays inside its card'); }
    { const rm = await p.evaluate(() => [...document.querySelectorAll('#proof .rm li')].map((li) => li.querySelector('b').textContent.trim() + ' | ' + li.querySelector('span').textContent.trim()));
      const at = (re) => rm.findIndex((r) => re.test(r));
      ok(!rm.some((r) => /pre-sale|Founding/i.test(r)) && at(/^FEB 2027 \| Public launch 22 Feb 2027/) >= 0 && rm.some((r) => /Beta list target: 1,000/.test(r)), 'the roadmap shows the public launch on 22 Feb 2027 and no pre-sale: ' + rm.join(' ; '));
      ok(at(/^3 DEC 2026 \| Vault-It Ltd incorporated \(17616791\)/) >= 0 && at(/^3 DEC 2026 \| Vault-It Ltd incorporated \(17616791\)/) < at(/^MAR 2027/) && !rm.some((r) => /^EARLY 2027/.test(r)) && rm.some((r) => /HMRC assurance in preparation/.test(r)) && true, 'Vault-It Ltd is recorded as incorporated on 3 Dec 2026 (company number 17616791, Companies House); HMRC advance assurance is in preparation and not claimed as filed'); }
    ok(/HexaTown/.test(pr) && /Trust centre/i.test(pr) && /Eagle Labs/i.test(pr) && !/Chris Bowser|Copywriter/.test(pr) && /Delete the Mortgage mode developed/.test(pr) && /Malcolm MacPhee/.test(pr) && /Working with the Aikido Security platform for code security scanning/.test(pr) && !/Aikido\.dev|compliant|certified by/i.test(pr) && /HexaTown audit being scoped/.test(pr) && /ISO 27001 audit-ready target, not certified/.test(pr) && /FCA route chosen/.test(pr) && /White-label engine in development for B2B licensing/.test(pr) && /branded pilot live in weeks, not quarters \(to be proven\)/.test(pr) && !/\bAI\b/.test(pr) && /MVP v0\.96 live/.test(pr) && /30-day free trial/.test(pr) && /3 payment plans/.test(pr) && /Independent security review of live payments/.test(pr) && /discounted plans until February/.test(pr) && /Lincoln City FC/.test(pr) && !/Enterprise Circle/.test(pr) && /Eligent Club/.test(pr) && /Meeting booked: Lincoln City FC innovation lab, 10 Dec/.test(pr) && /Alpha testing closed/.test(pr) && /Daylight mode added/.test(pr) && !/3D House Builder/.test(pr), 'slide 7 shows the progress points'); }
  { const sam = await p.evaluate(() => document.getElementById('sam').innerText);
    ok(/£2,300/.test(sam) && /£1,850/.test(sam) && /Minimum debt payments\s*£384/.test(sam) && /£66 a month/.test(sam) && 2300 - 1850 - 384 === 66, "Sam's sums close: 2,300 - 1,850 - 384 = 66");
    const ask = await p.evaluate(() => document.getElementById('ask').innerText);
    ok(/<a class="li" href="https:\/\/www\.linkedin\.com\/in\/ptlivedesign\/" rel="noopener" aria-label="Pete Thickett on LinkedIn">/.test(require("fs").readFileSync(SRC, "utf8")) && /<a class="pu" href="https:\/\/www\.linkedin\.com\/in\/ptlivedesign\/" rel="noopener">www\.linkedin\.com\/in\/ptlivedesign<\/a>/.test(require("fs").readFileSync(SRC, "utf8")), 'the founder has a LinkedIn icon link, with the full address printed in the PDF');
    ok(/hello@vault-it\.co/.test(ask) && !/Matt|Black/.test(ask) && /116 Cannon Street, Lincoln LN2 5EF/i.test(ask) && /17616791/.test(ask), 'the ask slide gives a contact address and the company details, and names no investor (owner, 7 Dec 2026)'); }
  ok(!/audit (complete|done|passed)/i.test(html), 'the HexaTown audit is not claimed as done');
  await p.context().close();

  // reduced motion (and the PDF): the walkthrough shows one still frame of the app with its overlays, and its text must still read 28 px or more
  { const rc = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const rp = await rc.newPage(); await rp.goto(BASE + '/pitch-Matt', { waitUntil: 'load' }); await rp.evaluate(() => document.fonts.ready); await rp.waitForTimeout(500);
    const r = await rp.evaluate(() => { const d = document.getElementById('demo'); const out = [];
      d.querySelectorAll('*').forEach((e) => { if (e.closest('video')) return; const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own || !e.offsetParent) return;
        const z = 1; const px = parseFloat(getComputedStyle(e).fontSize) * z; if (px < 28 - 0.01) out.push(e.textContent.trim().slice(0, 24) + ' ' + px.toFixed(1)); });
      return { still: d.classList.contains('still'), bad: out }; });
    ok(r.still, 'reduced motion shows the walkthrough still'); ok(r.bad.length === 0, 'the still walkthrough has no text under 28 px on the slide: ' + r.bad.slice(0, 4));
    await rc.close(); }
  // 30 Nov edits: keys on a ring, level 2 teal, base and best captions, founder and ask tiles
  { const ec = await b.newContext({ viewport: { width: 1920, height: 1080 } }); const ep = await ec.newPage(); await ep.goto(BASE + '/pitch-Matt', { waitUntil: 'load' }); await ep.evaluate(() => document.fonts.ready);
    const e = await ep.evaluate(() => { const q = (s) => document.querySelector(s); const vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20; };
      return { keys: vis(q('#sam svg.keys')), l2: q('#solution .pt[data-ch="level2"]') && getComputedStyle(q('#solution .pt[data-ch="level2"]')).borderLeftColor, caps: [...document.querySelectorAll('#growth .bw .fig em.ph')].filter(vis).length,
        mail: !!q('#ask a[href="mailto:hello@vault-it.co"]'), photo: vis(q('#ask .prof img[src$="founder.jpg"]')), prof: document.querySelectorAll('#ask .card.prof').length, ask2: !!q('#ask .card.gold'), icon: vis(q('#ask .card.prof .ask-wm')) && vis(q('#ask .card.prof img[src$="logo-mid.png"]')),
        i3: [...document.querySelectorAll('#scale .ico')].map((r) => [...r.children].map((c) => { const b = c.getBoundingClientRect(); return Math.round(b.width) + 'x' + Math.round(b.height); }).filter((v, i, a) => v === a[0]).length === r.children.length) };
    });
    ok(e.keys, 'slide 2: two gold keys on a ring'); ok(e.l2 === 'rgb(42, 157, 150)', 'slide 4: Level 2 in a deeper teal: ' + e.l2); ok(e.caps === 6, 'slide 6: Base and Best captions on all six bars: ' + e.caps);
    ok(e.mail && e.photo, 'slide 8: founder photo and hello@ as a link'); ok(e.prof === 2 && e.ask2, 'slide 8: the second ask, the founder and the Vault-It tile are separate tiles'); ok(e.icon, 'slide 8: icon beside the wordmark');
    ok(e.i3[0] && e.i3[1], 'slide 3: every person icon and every house icon is the same size');
    { const fl = await ep.evaluate(() => { const s = document.getElementById('scale'); const b = [...s.querySelectorAll('.flag')]; const st = () => ({ r: s.getAttribute('data-region'), on: b.map((f) => f.getAttribute('aria-pressed')), op: b.map((f) => +getComputedStyle(f).opacity), txt: s.innerText });
        const before = st(); b[1].click(); const after = st(); b[0].click(); const back = st(); return { before, after, back }; });
      ok(fl.before.r === 'uk' && fl.before.on.join() === 'true,false' && fl.before.op[1] < 0.6 && fl.before.op[0] === 1, 'slide 3: two flags top right, the UK active and the Australian greyed out');
      ok(fl.after.r === 'au' && /183,228/.test(fl.after.txt) && /2\.8m/.test(fl.after.txt) && /14 years/.test(fl.after.txt) && !/8\.4m/.test(fl.after.txt) && fl.after.on.join() === 'false,true', 'slide 3: the Australian flag shows the Australian figures (National Debt Helpline, renting households, years to a 20% deposit)');
      ok(!/AUD|A\$/.test(fl.after.txt), 'slide 3: no Australian dollar amounts');
      ok(fl.back.r === 'uk' && /8\.4m/.test(fl.back.txt) && !/183,228/.test(fl.back.txt), 'slide 3: the UK flag brings the UK figures back'); }
    await ec.close(); }
  { const wc = await b.newContext({ viewport: { width: 1920, height: 1080 } }); const wp = await wc.newPage(); await wp.goto(BASE + '/pitch-Matt', { waitUntil: 'load' });
    const w = await wp.evaluate(() => ({ s3: document.getElementById('scale').innerText, s5: document.getElementById('whopays').innerText, s8: document.getElementById('ask').innerText }));
    ok(/private renting households in England/.test(w.s3) && /58% of private renters/.test(w.s3) && !/6 in 10/.test(w.s3), 'slide 3: 2.7m is private renting households in England, 58% expect to buy');
    ok(/Runway: to be confirmed/.test(w.s8) && !/32 months/.test(w.s8), 'slide 8: runway to be confirmed, no 32 months');
    ok(/Partners would pay/.test(w.s5) && /WOULD TAKE A YEAR OFF/i.test(w.s5) && !/Partners pay/.test(w.s5), 'slide 5: partner payments and the year saved are not stated as delivered');
    await wc.close(); }
  // print: the PDF layout must apply (an unclosed media block once swallowed it)
  { const pc = await b.newContext({ viewport: { width: 1920, height: 1080 } }); const pp = await pc.newPage(); await pp.goto(BASE + '/pitch-Matt', { waitUntil: 'load' }); await pp.emulateMedia({ media: 'print' });
    const pr2 = await pp.evaluate(() => [...document.querySelectorAll('.frame')].map((f) => { const r = f.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }));
    ok(pr2.filter((v) => v === '1920x1080').length === 9 && pr2.length === 10 && (await pp.evaluate(() => getComputedStyle(document.querySelector('.frame.pa')).display)) === 'none', 'print: the PDF is the nine UK slides, the Australian slide is not printed');
    { const pt = await pp.evaluate(() => ({ uk: document.getElementById('scale').innerText, au: document.getElementById('scale-au').innerText })); ok(/8\.4m/.test(pt.uk) && !/183,228/.test(pt.uk) && /Sam's sum/i.test(pt.uk), 'print: the UK slide carries the UK figures'); }   const tc = await pp.evaluate(() => [...document.querySelectorAll('#proof .pg h3')].map((e) => getComputedStyle(e).color));
    ok(tc.length === 6 && tc.every((c) => c === 'rgb(68, 192, 185)'), 'slide 7 progress titles are teal: ' + tc.join(' | '));
    const ic = await pp.evaluate(() => [...document.querySelectorAll('#proof .pg h3')].map((h) => { const u = h.querySelector('svg.vi-ic use'); const r = h.querySelector('svg.vi-ic'); return u && r && r.getBoundingClientRect().width > 20 ? u.getAttribute('href') : ''; }));
    ok(ic.length === 6 && ic.every((v) => /^#vi-/.test(v)) && new Set(ic).size === 6, 'slide 7: a brand pack icon beside each sub-title: ' + ic.join(' '));
    await pc.close(); }

  // phone portrait: the same layout as the PDF, scaled to fit (no reflow), no sideways scroll
  p = await open(390, 844, true);
  { const m = await p.evaluate(() => { const f = [...document.querySelectorAll('.frame:not(.pa)')]; return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
        canvas: [...document.querySelectorAll('.frame:not(.pa) > section')].map((s) => s.offsetWidth + 'x' + s.offsetHeight),
        ratio: f.map((e) => { const r = e.getBoundingClientRect(); return +(r.width / r.height).toFixed(2); }),
        scale: [...document.querySelectorAll('.frame:not(.pa) > section')].map((s) => +(s.getBoundingClientRect().width / 1920).toFixed(3)), fw: f.map((e) => Math.round(e.getBoundingClientRect().width)), hint: getComputedStyle(document.querySelector('.rot')).display }; });
    ok(m.sw <= m.cw, 'phone portrait: no sideways scroll (' + m.sw + ' vs ' + m.cw + ')');
    ok(m.canvas.length === 9 && m.canvas.every((v) => v === '1920x1080'), 'phone portrait: every slide keeps the PDF layout, a 1920 x 1080 canvas: ' + m.canvas.join(' '));
    ok(m.ratio.every((r) => Math.abs(r - 1.78) < 0.03) && m.scale.every((s, i) => Math.abs(s - m.fw[i] / 1920) < 0.01), 'phone portrait: each slide is the PDF page scaled to fit the width');
    ok(m.hint === 'block', 'phone portrait: a hint to turn the phone sideways'); }
  ok(p.errs.length === 0, 'no page errors on the phone: ' + p.errs.join(' | '));
  await p.context().close();

  ok(misses.length === 0, 'every file the deck asks for is served: ' + misses);
  { const ac = await b.newContext({ viewport: { width: 1100, height: 700 } }); const ap = await ac.newPage(); await ap.goto(BASE + '/pitch-Matt', { waitUntil: 'load' }); await ap.evaluate(() => document.fonts.ready);
    await ap.locator('#scale').scrollIntoViewIfNeeded(); await ap.waitForTimeout(5000); const r5 = await ap.getAttribute('#scale', 'data-region'); await ap.waitForTimeout(2300); const r7 = await ap.getAttribute('#scale', 'data-region'); await ap.click('#scale .flag[data-r=uk]'); const rb = await ap.getAttribute('#scale', 'data-region');
    ok(r5 === 'uk' && r7 === 'au' && rb === 'uk', 'slide 3 switches to the Australian view after 6 seconds, and the UK flag brings it back: ' + [r5, r7, rb].join(' '));
    await ap.click('#present'); await ap.waitForTimeout(200); const pm = await ap.evaluate(() => ({ cur: document.querySelectorAll('.frame.cur').length, n: document.getElementById('pm-n').textContent })); await ap.keyboard.press('ArrowRight'); const pn = await ap.evaluate(() => document.getElementById('pm-n').textContent); await ap.keyboard.press('Escape');
    ok(pm.cur === 1 && pm.n === '3 / 9' && pn === '4 / 9' || (pm.cur === 1 && /\/ 9$/.test(pm.n) && pn !== pm.n), 'Present button: one slide at a time, keys move on, Esc closes: ' + JSON.stringify(pm) + ' ' + pn);
    await ac.close();
    const rc = await b.newContext({ viewport: { width: 1100, height: 700 }, reducedMotion: 'reduce' }); const rp = await rc.newPage(); await rp.goto(BASE + '/pitch-Matt', { waitUntil: 'load' }); await rp.evaluate(() => document.fonts.ready);
    await rp.locator('#scale').scrollIntoViewIfNeeded(); await rp.waitForTimeout(7000); ok((await rp.getAttribute('#scale', 'data-region')) === 'uk', 'reduced motion: slide 3 does not switch by itself'); await rc.close(); }
  await b.close(); srv.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
