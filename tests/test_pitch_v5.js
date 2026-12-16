// Deck v5 (vault-it.co/pitch-Matt-v5): the truth gate, the FCA line on every slide, no em dashes, no sideways scroll on a phone,
// every number on slides 2, 7, 8 and 10 traceable to the model document or the November deck, and only the three allowed fonts.
require('./lib/vi');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), { pathToFileURL } = require('url');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(__dirname, '..'), DIST = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vaultit-pv5-'));
const FCA = 'Not regulated by the FCA. Not financial advice.';
// banned wording (docs/briefs/DECK5_REGULATORY.md sections 2 and 3, and the master brief's DROP list)
const BANNED = [/SEIS[- ]eligible/i, /SEIS qualified/i, /SEIS approved/i, /SEIS registered/i, /tax-free/i, /guaranteed relief/i, /50% relief/i, /HMRC approved/i, /assurance received/i, /assurance applied for/i,
  /letters? of intent/i, /first building society pilot/i, /seed round/i, /£1m to £1\.5m/i, /only Vault-It/i, /32 months/i, /paying customers?/i, /compliant/i, /certified/i, /pen[- ]?test/i,
  /\bFCA[- ](approved|authorised|regulated)\b/i, /\bregulated by the FCA\b(?<!Not regulated by the FCA)/i, /Cobble/i, /Matt Black/i, /HexaTown/i, /Aikido/i, /Barclays/i, /Eagle Labs/i, /Enterprise Circle/i];
const CORE = ['cover', 'problem', 'dates', 'product', 'compete', 'market', 'business', 'profit', 'team', 'ask'];
const APPX = ['a-reg', 'a-acq', 'a-fc', 'a-gr', 'a-ui', 'a-road', 'a-open'];
// numbers that are given in the master brief or derived on the slide, each with its source (everything else must be found in the model document or the November deck)
const ALLOW = { '16,874': 'Sam, matt.html', '66': 'Sam, matt.html', '1': 'one in seven wording', '7': 'in 1 in 7', '5.99': 'plan price, matt.html', '30': 'free trial, matt.html', '50': '£50 a month more, matt.html', '15': 'accounts 7 Dec (model doc A table)', '11': 'saved figures / waiting list / feedback rounds (brief)', '8': 'confirmed on the waiting list (model doc)', '10': 'interviews / 10 to 20 outside users (brief)', '20': '10 to 20 outside users (brief)', '0.02': 'cost to serve £0.021 (model doc)', '0.24': 'heavy payer (model doc)', '27': 'runway low end (model doc section 3)', '36': 'runway high end and horizon (model doc section 3)', '3': 'stage 3 / 36', '2': '2 customers on paid plans (brief)', '2026': 'year', '2035': 'Sam keys date', '2036': 'Sam keys date from the engine run (parent brief 16 Dec)', '2034': 'Sam keys date', '250,000': 'the ask', '2027': 'closing March 2027', '63': 'use of funds', '10%': 'use of funds', '9': 'use of funds', '5': 'use of funds', '13': 'use of funds', '158,000': 'use of funds', '25,000': 'use of funds', '22,000': 'use of funds', '12,000': 'use of funds', '33,000': 'use of funds', '4': 'plan 4%', '6': 'delayed 6 months', '12': 'delayed 12 months', '100': 'partners 100%', '25': 'partners 25%', '0': 'partners 0%', '19': 'Nov 2026', '7.': '', '149,822': 'Year 3 costs, model doc', '8.4': 'MaPS, matt.html', '8.1': 'earlier deck, PITCH_DECK_V4_NOTES', '163,916': 'StepChange, matt.html', '450': 'a day, matt.html', '2025': 'StepChange', '2023': 'MaPS fieldwork', '17616791': 'company number', '2300': '', '2,300': 'Sam, matt.html', '1,850': 'Sam, matt.html', '384': 'Sam, matt.html', '34': 'Sam age, matt.html', '3 Dec': '' };

(async () => {
  cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: DIST }, stdio: ['ignore', 'ignore', 'inherit'] });
  const { route } = await import(pathToFileURL(path.join(ROOT, 'worker', 'index.mjs')).href);
  const TYPES = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.js': 'text/javascript' };
  const srv = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'), r = route('vault-it.co', u.pathname), f = r.file && path.join(DIST, r.file);
    if (!f || !fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }).listen(0);
  const BASE = 'http://127.0.0.1:' + srv.address().port + '/pitch-Matt-v5';
  const b = await chromium.launch();
  const open = async (w, h) => { const ctx = await b.newContext({ viewport: { width: w, height: h } }), pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(e.message)); await pg.goto(BASE, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(500); return pg; };
  const p = await open(1280, 900);
  const ids = await p.evaluate(() => [...document.querySelectorAll('.frame > section')].map((s) => s.id));
  ok(ids.join() === CORE.concat(APPX).join(), 'ten core slides then the seven appendix slides: ' + ids.join());
  const texts = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.frame > section')].map((s) => [s.id, s.innerText])));
  const html = fs.readFileSync(path.join(ROOT, 'site/pitch-eligent/matt-v5.html'), 'utf8');
  // the FCA line on every slide
  for (const id of ids) ok(texts[id].replace(/\s+/g, ' ').includes(FCA), id + ': carries "' + FCA + '"');
  // truth gate
  const all = Object.values(texts).join('\n') + '\n' + html;
  for (const re of BANNED) ok(!re.test(all), 'truth gate: no ' + re);
  ok(!/\bpaying\b/i.test(Object.values(texts).join(' ')), 'truth gate: the word "paying" never appears in a claim about customers');
  const bus = texts.business.replace(/\s+/g, ' ');
  ok(/2 customers on paid plans, in their free trial/.test(bus) && /Nobody has been charged/.test(bus) && /Revenue to date is £0/.test(bus), 'slide 7: 2 customers on paid plans, in their free trial, nobody charged, no revenue');
  ok(/first charges due late December/i.test(bus) && /Outside-user evidence is still thin/.test(bus) && /10 to 20 outside users/.test(bus), 'slide 7: first charges late December and the thin-evidence line');
  ok(/Sam would pay £5\.99 a month after a free 30-day trial/.test(texts.business.replace(/\s+/g, ' ')) && !/\[U\]|off by default|promise view|stage 0/i.test(Object.entries(texts).filter(([k]) => !k.startsWith('a-')).map((e) => e[1]).join(' ')), 'main slides carry no internal notes ([U], off by default, promise view, stage 0) and Sam would pay');
  ok(/No revenue partner agreed/.test(texts.business) && /No revenue partner agreed/.test(texts['a-road']) && /No revenue partner is approached or agreed\. The only thing signed is a mutual NDA with Lincoln City FC Innovation Lab \(14 December 2026\)\. A prospective partnership is being explored; nothing else is agreed\./.test(texts['a-reg'].replace(/\s+/g, ' ')), 'one wording on partners: full on the regulatory slide, short elsewhere');
  ok(!/No partner has been approached|no partner approached/i.test(all), 'no flat "no partner approached" next to the NDA');
  ok(!/If one were/.test(all) && !/15 to 20% equity/.test(all) && !/DOWNLOAD THE PDF/.test(all), 'no unsourced equity, no download button, no "if one were"');
  ok(/No case breaks even inside 36 months; the plan depends on partners we have not approached\./.test(texts.profit.replace(/\s+/g, ' ')), 'slide 8: the headline matches the brief');
  ok(/about 27 to 36 months for the base plan on assumed costs; consumer only is shorter, about 20 to 21 months.*to be confirmed with real monthly spend/.test(texts.profit.replace(/\s+/g, ' ')), 'slide 8: runway is a range and an assumption');
  ok(/Today our edge is focus, speed and no bank login\. Lasting defensibility depends on signed partners and user data, and we have neither yet\./.test(texts.compete.replace(/\s+/g, ' ')), 'slide 5: the honest defensibility line');
  ok(/An estimate from what you enter, not a mortgage offer; lenders decide\./.test(texts.dates.replace(/\s+/g, ' ')) && /EXAMPLE/.test(texts.dates), 'slide 3: labelled EXAMPLE with the lenders-decide caveat');
  ok(/ceiling, not forecast/i.test(texts.market), 'slide 6: ceiling, not forecast');
  ok(/aimed at SEIS|Aimed at SEIS/.test(texts.ask) && /not filed/.test(texts.ask) && /Valuation to be agreed/.test(texts.ask) && /£250,000/.test(texts.ask) && /March 2027/i.test(texts.ask), 'slide 10: £250,000, March 2027, SEIS hedged, valuation to be agreed');
  ok(/I built Vault-It because no money app worked for how my brain works/.test(texts.team) && !/To confirm with Pete/.test(texts.team) && !/low £30,000s/.test(all), 'slide 9: the founder why is in, slide 17 has no stale item');
  ok(/2,206/.test(texts.profit) && /2,679/.test(texts.profit) && /3\.8 times/.test(texts.profit) && /What would have to be true/.test(texts.profit), 'slide 8: what would have to be true (2,206, 2,679, 3.8 times)');
  ok(/Unagreed upside/.test(texts['a-gr']) && /No partnership, marketing support or programme place is agreed/.test(texts['a-gr'].replace(/\s+/g, ' ')) && /churn is not modelled/i.test(texts['a-gr']) && /71 to 137 months/.test(texts['a-acq']) && /unverified/.test(texts['a-acq']), 'growth table caveats, unagreed upside line and the paid-marketing estimate');
  { const named = Object.entries(texts).filter(([, v]) => /Lincoln City/.test(v)).map(([k]) => k); ok(named.join() === 'a-reg,a-gr,a-road,a-open' || named.join() === 'a-reg,a-gr,a-road', 'Lincoln City FC Innovation Lab is named only on the owner-approved appendix slides: ' + named.join());
    ok(/Prospective partnership with Lincoln City FC Innovation Lab: visibility and early users \(NDA signed December 2026; terms to be agreed\)/.test(texts['a-road'].replace(/\s+/g, ' ')) && !/(partnership|marketing support|programme place)[^.]*\b(is|are) agreed(?!;)/i.test(texts['a-road']), 'roadmap: JAN 2027 prospective partnership, terms to be agreed, nothing described as agreed'); }
  ok(!/nothing signed/i.test(all), 'no flat "nothing signed" claim while the appendix names the NDA');
  ok(/OCT 2035/.test(texts.dates) && /MAY 2035/.test(texts.dates) && /JAN 2036/.test(texts.dates) && /Oct 2034/.test(texts.dates) && /Jan 2035/.test(texts.dates) && /£40,000 gross salary/.test(texts.dates) && !/To confirm with Pete/.test(texts.dates), 'slide 3: engine dates for Sam, the £40,000 assumption stated, no pills');
  ok(!/Aug(ust)? 203[45]/i.test(all), 'no August 2035 or 2034 keys date anywhere');
  { const lg = path.join(ROOT, 'site/pitch-eligent/pitch/lcfc-innovation-lab-logo.svg'), sv = fs.existsSync(lg) ? fs.readFileSync(lg, 'utf8') : ''; ok(/lcfc-innovation-lab-logo\.svg/.test(html) && /<svg/.test(sv) && !/<script|onload|href=|xlink|<image/i.test(sv) && !/https?:\/\/(?!www\.w3\.org)/.test(sv.replace(/xmlns="[^"]*"/g, '')) && !/LOGO TO ADD/.test(all), 'the lab logo is a local plain SVG, no script or outside link, and the placeholder box is gone'); }
  // no em dashes (or en dashes) anywhere
  ok(!/[—–]/.test(all), 'no em or en dashes');
  // use of funds adds to £250,000
  { const pots = [158000, 25000, 22000, 12000, 33000], t = texts.ask; ok(pots.reduce((a, c) => a + c, 0) === 250000 && pots.every((v) => t.includes('£' + v.toLocaleString('en-GB'))), 'use of funds: five pots add to £250,000 and all appear'); }
  // every number on slides 2, 7, 8, 10 traceable
  { const model = fs.readFileSync(path.join(ROOT, 'docs/briefs/DECK5_MODEL.md'), 'utf8'), matt = fs.readFileSync(path.join(ROOT, 'site/pitch-eligent/matt.html'), 'utf8'), src = model + '\n' + matt;
    const bad = [];
    for (const id of ['problem', 'business', 'profit', 'ask']) {
      const toks = (texts[id].match(/\d[\d,]*\.?\d*/g) || []).map((x) => x.replace(/[.,]+$/, ''));
      for (const tk of new Set(toks)) { if (ALLOW[tk] !== undefined) continue; if (src.includes(tk)) continue; bad.push(id + ':' + tk); } }
    ok(bad.length === 0, 'every number on slides 2, 7, 8 and 10 is in the model document, the November deck or the brief' + (bad.length ? ' (untraced: ' + bad.join(', ') + ')' : '')); }
  // fonts: only Syne, DM Sans and Share Tech Mono (with generic fallbacks), in the CSS, the inline styles and the SVG
  { const fam = new Set(); const re = /font(?:-family)?\s*[:=]\s*["']?([^;"}]*?(?:Syne|DM Sans|Share Tech Mono|Chakra|Arial|Courier|sans-serif|monospace)[^;"}]*)/gi; let m;
    while ((m = re.exec(html))) m[1].split(',').forEach((f) => { f = f.replace(/["']/g, '').trim().replace(/^\d.*?\s(?=[A-Za-z])/, '').replace(/^(?:\d+\s+)?\d+px\/?[\d.]*\s*/, ''); if (/[A-Za-z]/.test(f)) fam.add(f); });
    const okF = /^(Syne|DM Sans|Share Tech Mono|Arial|Courier New|sans-serif|monospace|var\(--head\)|inherit)$/;
    const odd = [...fam].filter((f) => !okF.test(f.replace(/^\d+\s+/, '')) && !/^\d/.test(f));
    ok(odd.length === 0 && !/Chakra|Vaultform|Vault-form/i.test(html), 'fonts in the page are Syne, DM Sans and Share Tech Mono only' + (odd.length ? ' (found: ' + odd.join(' | ') + ')' : ''));
    const used = await p.evaluate(() => { const s = new Set(); document.querySelectorAll('.frame *').forEach((e) => { const f = getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim(); if (e.textContent.trim() && e.children.length === 0) s.add(f); }); return [...s]; });
    ok(used.every((f) => /^(Syne|DM Sans|Share Tech Mono|Arial)$/.test(f)), 'rendered text uses only the three fonts: ' + used.join(', ')); }
  // the sample household link and the PDF
  ok(/vault-it\.co\/demo-a/.test(texts.product) && /no sign-in/.test(texts.product), 'slide 4: links to vault-it.co/demo-a, no sign-in');
  ok(fs.existsSync(path.join(ROOT, 'site/pitch-eligent/pitch/Vault-It-investor-deck-Dec-2026-v5.pdf')) && fs.statSync(path.join(ROOT, 'site/pitch-eligent/pitch/Vault-It-investor-deck-Dec-2026-v5.pdf')).size > 20000, 'the PDF exists as a file');
  ok(p.errs.length === 0, 'no page errors: ' + p.errs.join('; '));
  // phone: no sideways scroll, slides scale to the width
  const ph = await open(390, 844);
  const w = await ph.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, fr: [...document.querySelectorAll('.frame')].every((f) => f.getBoundingClientRect().right <= innerWidth + 1) }));
  ok(w.sw <= w.iw && w.fr, 'no sideways scroll at 390 px (scrollWidth ' + w.sw + ' of ' + w.iw + ')');
  // nothing runs off the bottom or right of a slide
  { const over = await p.evaluate(() => [...document.querySelectorAll('.frame > section')].map((s) => { const sr = s.getBoundingClientRect(), bad = []; s.querySelectorAll('*').forEach((e) => { if (e.closest('svg') && e.tagName !== 'svg') return; const r = e.getBoundingClientRect(); if (r.width && (r.bottom > sr.bottom + 2 || r.right > sr.right + 2)) bad.push(e.tagName); }); return bad.length ? s.id : ''; }).filter(Boolean));
    ok(over.length === 0, 'nothing runs off a slide' + (over.length ? ': ' + over.join() : '')); }
  // the footer line never overlaps the slide's content
  { const clash = await p.evaluate(() => [...document.querySelectorAll('.frame > section')].map((s) => { const f = s.querySelector('.foot'); if (!f) return s.id + ' (no foot)'; const fr = f.getBoundingClientRect(); let hit = ''; [...s.children].forEach((c) => { if (c === f || c.classList.contains('apx')) return; const r = c.getBoundingClientRect(); if (r.bottom > fr.top + 1 && r.top < fr.bottom && r.right > fr.left && r.left < fr.right) hit = s.id + ' ' + c.tagName; }); return hit; }).filter(Boolean));
    ok(clash.length === 0, 'the footer line does not overlap slide content' + (clash.length ? ': ' + clash.join('; ') : '')); }
  await b.close(); srv.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL: crashed:', e.stack); process.exit(1); });
