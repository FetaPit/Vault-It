// vault-it.co/pitch-Eligent-five: the five-minute pitch (owner, 19 Nov 2026: "a new pitch deck refined from all feedback deliverable in 5 mins
// verbally ... interacive"), served through the real Worker routing from the real build. Ten slides, problem first, the team on a slide of its own after the solution
// (owner, 1 Dec 2026: "Make those two changes to the five-minute deck": the team its own slide; a real app screen and the demo link on the solution slide), a detailed roadmap before the ask; the figures are the v3
// business plan's (base and best case, consumers and partners together) and the live decks'; two switches (Sam's £50, base / best), a Notes
// view with the spoken script and a five-minute timer, the same Present view as the other decks; ends on £250,000 in ordinary shares (SEIS for UK co-investors; owner, 2 Dec 2026) plus one introduction.
require('./lib/vi');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), { pathToFileURL } = require('url');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROOT = path.join(__dirname, '..'), DIST = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vaultit-pitch-five-'));
const SRC = path.join(ROOT, 'site/pitch-eligent/five.html');

(async () => {
  cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: DIST }, stdio: ['ignore', 'ignore', 'inherit'] });
  ok(fs.existsSync(path.join(DIST, 'landing', 'pitch-Eligent-five.html')) && fs.existsSync(path.join(DIST, 'landing', 'pitch-eligent-five.html')), 'the build publishes pitch-Eligent-five.html and its lower-case alias');
  if (fails) { console.log('FAILURES ' + fails); process.exit(1); }
  const { route } = await import(pathToFileURL(path.join(ROOT, 'worker', 'index.mjs')).href);
  const TYPES = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.js': 'text/javascript', '.mp4': 'video/mp4' };
  const misses = [];
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); const r = route('vault-it.co', u.pathname);
    const f = r.file && path.join(DIST, r.file);
    if (!f || !fs.existsSync(f)) { misses.push(u.pathname); res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  }).listen(0);
  const BASE = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch();
  const open = async (w, h, touch, q) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch });
    const page = await ctx.newPage(); page.errs = []; page.on('pageerror', (e) => page.errs.push(e.message));
    await page.goto(BASE + '/pitch-Eligent-five' + (q || ''), { waitUntil: 'load' }); await page.waitForTimeout(400); return page;
  };
  const txt = (p, id) => p.evaluate((id) => (document.getElementById(id) || {}).innerText || '', id);
  const html = fs.readFileSync(SRC, 'utf8');

  let p = await open(390, 844, true);
  const n = await p.locator('.frame').count();
  ok(n === 10, 'ten slides for five minutes: ' + n);
  { const ids = await p.evaluate(() => [...document.querySelectorAll('.frame > section')].map((s) => s.id));
    ok(ids.join() === 'cover,sam,scale,solution,team,whopays,growth,proof,roadmap,ask', 'problem first, the team after the solution, the ask last: ' + ids); }
  ok(p.errs.length === 0, 'no page errors: ' + p.errs.join(' | '));
  const body = await p.evaluate(() => document.body.innerText);
  ok(/Not regulated by the FCA\. Not financial advice\./i.test(body), 'the FCA line is on the page');
  { const each = await p.evaluate(() => [...document.querySelectorAll('.frame > section')].filter((s) => !/NOT REGULATED BY THE FCA\. NOT FINANCIAL ADVICE\./i.test(s.innerText)).map((s) => s.id));
    ok(each.length === 0, 'every slide carries the FCA line: ' + each); }
  ok(!/—/.test(body) && !/—|&mdash;/.test(html), 'no em dashes');
  ok(!/Vault ?It\b|VaultIt|Vault·It/.test(body), 'the name is written Vault-It');
  { const hosts = [...html.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1]).filter((h, i, a) => a.indexOf(h) === i).sort();
    ok(hosts.join() === 'fonts.googleapis.com,fonts.gstatic.com,vault-it.co', 'no new outside hosts: ' + hosts.join(', '));
    ok(!/font-family:[^;"]*(Inter|Roboto|Helvetica|Georgia|Times)/i.test(html) && !/font:[^;"]*(Inter|Roboto|Helvetica|Georgia|Times)/i.test(html), 'fonts are Syne, DM Sans and Share Tech Mono only'); }
  ok(!/December 2027|break-even/i.test(body), 'the follow-up deck\'s December 2027 break-even line is not repeated');
  ok(!/testimonial|only \d+ left|was £/i.test(body), 'no testimonials, scarcity or reference prices');

  { const c = await txt(p, 'cover'); ok(/gives renters in debt one date for owning a home/i.test(c), 'the cover says what Vault-It does in one sentence'); }
  // Slide 2: Sam, from the live deck's example, with the £50 switch
  { const s = await txt(p, 'sam');
    ok(/34/.test(s) && /£16,874/.test(s) && !/24\.9%|9\.9%/.test(s) && /£2,300/.test(s) && /£1,850/.test(s) && /£66/.test(s), 'Sam\'s figures are the live deck\'s example');
    ok(/StepChange/i.test(s) && /7 Nov(ember)? 2026/i.test(s), 'Sam names the source of the averages and the date of the engine run');
    const read = () => p.evaluate(() => ({ keys: document.getElementById('sam-keys').textContent.trim(), free: document.getElementById('sam-free').textContent.trim(), on: (document.querySelector('#sam [data-sam][aria-pressed="true"]') || {}).dataset.sam }));
    let r = await read(); ok(r.on === 'min' && r.keys === 'August 2035' && r.free === 'August 2031', 'minimums only: debt-free August 2031, keys August 2035: ' + JSON.stringify(r));
    await p.evaluate(() => document.querySelector('#sam [data-sam="plus"]').click());
    r = await read(); ok(r.on === 'plus' && r.keys === 'August 2034', '£50 a month more: keys August 2034: ' + JSON.stringify(r));
    ok(/one year sooner/i.test(await txt(p, 'sam')), 'the switch says what £50 does: one year sooner');
    await p.evaluate(() => document.querySelector('#sam [data-sam="min"]').click()); r = await read(); ok(r.keys === 'August 2035', 'and back again'); }
  // Slide 3: how many, each with its source
  { const s = await txt(p, 'scale');
    ok(/8\.4m/.test(s) && /MaPS/.test(s) && /2\.7m/.test(s) && /English Housing Survey/i.test(s) && /£36,500/.test(s) && /9\.7 years/.test(s) && /£9,999/.test(s) && /£400 a month/.test(s), 'the problem in numbers, with sources');
    ok(/Moneybox/.test(s) && /Tembo/.test(s) && /below zero/i.test(s), 'competitors are named and the gap is stated');
    ok(/why now/i.test(s) && /First Time Buyer ISA/.test(s) && /April 2029/.test(s) && /Budget/.test(s), 'why now is on the problem slide: the First Time Buyer ISA from April 2029 (review, 19 Nov)');
    ok(/typical case/i.test(s) && /median/i.test(s), 'the 9.7 years sum is labelled as the typical case, not Sam\'s'); }
  { const s = await txt(p, 'solution'); ok(/below zero/i.test(s) && !/14,465/.test(s) && /August 2035/i.test(s) && !/March 2031/.test(s), 'the solution slide keeps Sam\'s date, one example through the deck');
    ok(await p.evaluate(() => !!document.querySelector('#solution video[src="pitch/house-build.mp4"][poster="pitch/house-still.jpg"][muted][playsinline]')), 'the 3D house builds on the solution slide');
    // owner, 1 Dec 2026: a real app screen and the demo link on the solution slide
    ok(await p.evaluate(() => { const i = document.querySelector('#solution img[src="pitch/clip-app.jpg"]'); return !!i && i.alt.length > 20 && i.complete && i.naturalWidth > 0; }) && /demo figures/i.test(s), 'a real app screen sits on the solution slide (the phone still the Matt deck uses), and the slide says its figures are demo figures');
    ok(await p.evaluate(() => !!document.querySelector('#solution a[href="https://vault-it.co/demo-a"]')), 'the demo link is on the solution slide, exactly https://vault-it.co/demo-a');
    { const g = await p.evaluate(() => { const sec = document.getElementById('solution'), k = sec.getBoundingClientRect().width / 1920, box = (e) => { const r = e.getBoundingClientRect(), o = sec.getBoundingClientRect(); return { l: (r.left - o.left) / k, r: (r.right - o.left) / k, t: (r.top - o.top) / k, b: (r.bottom - o.top) / k }; };
        const ph = box(sec.querySelector('img[src="pitch/clip-app.jpg"]')), txtR = Math.max(...[...sec.querySelectorAll('.pt p, .pt h3, h2')].map((e) => { const rg = document.createRange(); rg.selectNodeContents(e); const r = rg.getBoundingClientRect(); return (r.right - sec.getBoundingClientRect().left) / k; }));
        return { ph: ph, txtR: Math.round(txtR) }; });
      // the video's own row tag ("ROW n / 154 · x% OF DEPOSIT") reaches x = 1553 of 1920 through the whole loop, so the phone starts to the right of it
      ok(g.ph.l >= 1556 && g.ph.l > g.txtR + 40 && g.ph.r <= 1920 - 64 && g.ph.t >= 40 && g.ph.b - g.ph.t >= 440, 'the phone is large enough to read as the app, clear of the words and clear of the house and its row tag in the video: ' + JSON.stringify(g)); } }
  // Slide 5: the team, on a slide of its own (owner, 1 Dec 2026). The background lines are the live deck's own (site/pitch-eligent/index.html); no adviser names (owner, 19 Nov)
  { const s = await txt(p, 'team');
    ok(/Pete Thickett/.test(s) && /designed and built the app, the brand and the 3D engine/i.test(s), 'the team slide names the founder and what he built');
    ok(/7\+ years in brand, interactive and 3D/.test(s) && /Ministry of Defence/.test(s) && /architecture degree/i.test(s), 'his background is given in the live deck\'s own lines');
    ok(await p.evaluate(() => { const i = document.querySelector('#team img[src="img/founder.jpg"]'); return !!i && /Pete Thickett/.test(i.alt) && i.complete && i.naturalWidth > 0; }), 'the founder photo loads and has alt text');
    ok(await p.evaluate(() => document.querySelectorAll('#team [data-seat]').length === 2) && /technical co-founder/i.test(s) && /15 to 20% equity/.test(s) && /partnerships lead/i.test(s) && !/25%/.test(s), 'two open seats: a technical co-founder (15 to 20% equity) and a partnerships lead');
    ok(!/advis[eo]r/i.test(s) && !/February 2027|June 2027|September 2028/i.test(s), 'no advisers are named, and the dated milestones stay on the roadmap slide');
    const say = await p.evaluate(() => document.querySelector('.frame:has(#team) .say').textContent);
    ok(/designer who builds/i.test(say) && /15 to 20% equity/.test(say) && /partnerships lead/i.test(say), 'the script has the team\'s part: who built it and the two open seats'); }
  // Slide 5: who pays, B2B first, prices match Stripe and the plan
  { const s = await txt(p, 'whopays');
    ok(/£5\.99 a month/.test(s) && !/£7\.99|£6\.99/.test(s), 'the consumer price matches Stripe');
    ok(await p.evaluate(() => document.querySelectorAll('#whopays .card').length === 3 && [...document.querySelectorAll('#whopays .card p:not(.kicker):not(.pay)')].every((e) => e.textContent.split(/\s+/).length <= 10)), 'three partner cards, one short line each (ten words or fewer)');
    ok(/£738 to £936/.test(s) && /£18 to £40/.test(s) && /£185 to £234/.test(s) && /£10,000 to £25,000/.test(s) && /£1 to £3/.test(s) && /about £1/i.test(s), 'the three partner offers carry the plan\'s figures');
    ok(/No partner has been approached/i.test(s) && /assumption/i.test(s), 'it says the partner prices are untested'); }
  // Slide 6: consumers and partners together, base and best
  { const read = () => p.evaluate(() => { const o = { on: (document.querySelector('#growth [data-case][aria-pressed="true"]') || {}).dataset.case }; document.querySelectorAll('#growth [data-g]').forEach((e) => { o[e.dataset.g] = e.textContent.trim(); }); return o; });
    let g = await read();
    ok(g.on === 'base' && [g['subs-1'], g['subs-2'], g['subs-3']].join() === '101,318,580' && [g['partner-1'], g['partner-2'], g['partner-3']].join('|') === '0|833|4,500' && [g['rev-1'], g['rev-2'], g['rev-3']].join('|') === '£6,160|£55,068|£118,270', 'base case (the middle case, owner 19 Nov: "Adopt middle"): subscribers, partner-funded users and revenue by year: ' + JSON.stringify(g));
    ok(/lasts all three years/i.test(await txt(p, 'growth')) && /does not break even/i.test(await txt(p, 'growth')) && !/27 months|£100,166|203/.test(await txt(p, 'growth')), 'base case says it plainly: the money lasts the three years of the model, with no break-even inside them');
    ok(/600 sign-ups a month/.test(await txt(p, 'growth')) && /4% of them paying/.test(await txt(p, 'growth')), 'the base case states the sign-up and conversion assumptions it rests on');
    ok(/£149,822/.test(await txt(p, 'growth')) && !/pilot fee/i.test(await txt(p, 'growth')) && await p.evaluate(() => document.querySelectorAll('#growth .shr').length === 1 && document.querySelectorAll('#growth .key').length === 0 && /75% from partners/.test(document.querySelector('#growth .shr').textContent)), 'base case shows year-3 costs beside revenue; only year 3 carries the partner share and the legend rows are gone');
    { const base = await p.evaluate(() => [1, 2, 3].map((y) => Math.round(document.querySelector('#growth [data-b="rev-' + y + '"]').getBoundingClientRect().bottom)));
      ok(Math.max(...base) - Math.min(...base) <= 1, 'the three bars stand on one baseline: ' + base.join());
      const b = await p.evaluate(() => ({ bars: [1, 2, 3].map((y) => Math.round(document.querySelector('#growth [data-b="rev-' + y + '"]').getBoundingClientRect().height * 1920 / document.querySelector('.frame').clientWidth)), ghost: getComputedStyle(document.querySelector('#growth [data-h="rev-3"]')).display !== 'none', tag: document.querySelector('#growth [data-ghost]').innerText }));
      ok(b.bars[2] > b.bars[1] && b.bars[1] > b.bars[0] && b.ghost && /£429,814/.test(b.tag), 'the bars plot revenue and the best case shows as a dashed outline with its figure in the base view: ' + JSON.stringify(b)); }
    await p.evaluate(() => document.querySelector('#growth [data-case="best"]').click()); g = await read();
    ok(g.on === 'best' && [g['subs-1'], g['subs-2'], g['subs-3']].join('|') === '172|809|1,997' && [g['partner-1'], g['partner-2'], g['partner-3']].join('|') === '0|4,667|14,667' && [g['rev-1'], g['rev-2'], g['rev-3']].join('|') === '£20,793|£141,137|£429,814', 'best case: ' + JSON.stringify(g));
    ok(/£108,281/.test(await txt(p, 'growth')), 'best case: cash never below £108,281');
    ok(/model/i.test(await txt(p, 'growth')) && /not trading data/i.test(await txt(p, 'growth')), 'the growth slide says these are model outputs');
    await p.evaluate(() => document.querySelector('#growth [data-case="base"]').click()); }
  // Slide 7: where it is today
  { const s = await txt(p, 'proof');
    const t = await p.evaluate(() => [...document.querySelectorAll('#proof [data-now]')].map((e) => e.dataset.now + '=' + e.querySelector('b').textContent.trim()).join());
    ok(t === 'accounts=16,saved=13,waitlist=11,paying=2', 'traction as the database has it on 27 Nov 2026 (owner, 19 Nov: "Go" on database counts in place of 26), with one paying subscriber (owner, 2 Dec 2026: "1 paying subscriber"): ' + t);
    ok(/counts from the vault-it database, 27 nov 2026/i.test(s) && /paid-plan customers from stripe, 3 dec 2026/i.test(s) && !/founder's count/i.test(s) && !/\b26\b/.test(s), 'the slide says where the counts come from, dates the paying subscriber separately, and 26 is gone');
    ok(/since the 7 november pitch/i.test(s) && /v0\.95/.test(s) && /v0\.96 live/.test(s) && /10 November/.test(s) && /live demo/i.test(s) && /follow-up deck/i.test(s) && /business plan v3/i.test(s) && /36-month/.test(s), 'progress since the 7 Nov pitch: v0.95 released 10 Nov, the live demo, the follow-up deck, plan v3 and its 36-month model');
    ok(await p.evaluate(() => document.querySelectorAll('#proof .now').length === 4 && document.querySelectorAll('#proof .pt').length === 2), 'the proof slide is thinned: four tiles and two blocks (the roadmap slide carries what is next, the team slide carries the founder and the open seats)');
    ok(/HelpBnk Starter Kit/.test(s) && !/Web Summit|Vanta|Greenborough|uptime/i.test(s), 'the HelpBnk Starter Kit is named; Web Summit, Vanta, Greenborough and the uptime monitor stay off (owner, 19 Nov)');
    ok(/trust centre in development/i.test(s) && /HexaTown/.test(s) && /security and compliance/i.test(s) && /NDA signed/i.test(s) && !/ISO 27001 certified|certified to ISO|SOC 2/i.test(s), 'the trust centre is in development and HexaTown is named, with no certificate claimed (owner, 19 Nov)');
    ok(/27 November 2026/i.test(s) && /2 customers on paid plans/i.test(s) && !/paying subscriber/i.test(s) && !/pre-revenue|paying yet/i.test(s) && !/15 to 20% equity|technical co-founder|partnerships lead/i.test(s) && !/25%/.test(s) && !/February 2027|September 2028/i.test(s), 'dated, with one paying subscriber in place of pre-revenue (owner, 2 Dec); the open seats have moved to the team slide and are not said twice; the dated milestones live on the roadmap slide'); }
  // Slide 8: the roadmap as a timeline infographic (owner, 20 Nov 2026: "Add a detailed roadmap slide.", then "Make the roadmap a clear infographic"); milestones and months from business plan v3's Roadmap tab
  { const r = await txt(p, 'roadmap');
    const g = await p.evaluate(() => { const sec = document.getElementById('roadmap'), k = sec.getBoundingClientRect().width / 1920; const ms = [...sec.querySelectorAll('.rd [data-m]')]; const dots = [...sec.querySelectorAll('.rd .dot')].map((d) => { const b = d.getBoundingClientRect(); return Math.round((b.left + b.width / 2 - sec.getBoundingClientRect().left) / k); }); const line = sec.querySelector('.rd .line').getBoundingClientRect();
      return { n: ms.length, when: ms.map((e) => e.dataset.m).join(), kinds: ms.map((e) => e.dataset.kind).join(), sides: ms.map((e) => e.dataset.side).join(''), words: ms.map((e) => e.innerText.trim().split(/\s+/).length), dots: dots, lineW: Math.round(line.width / k), big: [...sec.querySelectorAll('.rd [data-m].big')].map((e) => e.dataset.m).join(), key: [...sec.querySelectorAll('.rdkey span')].map((e) => e.textContent.trim()).join(), table: sec.querySelectorAll('.rm,table').length }; });
    ok(g.n === 9 && g.when === '2026-12,2027-01,2027-03,2027-06,2027-07,2027-12,2028-06,2028-09,2028-12', 'nine milestones (ISO 27001 audit-ready target sits with the March 2027 round close; owner, 2 Dec 2026) in date order, today to the seed round: ' + g.when);
    ok(g.table === 0 && g.lineW > 1500 && g.dots.length === 9 && g.dots.every((x, i) => i === 0 || x > g.dots[i - 1] + 100), 'it is a timeline, not a table: one line across the slide with nine points along it, left to right: ' + JSON.stringify(g.dots));
    ok(g.sides === 'babababababa'.slice(0, 9) && g.words.every((w) => w <= 9), 'milestones alternate below and above the line, nine words or fewer each: ' + g.sides + ' ' + g.words.join());
    ok(g.big === '2027-03,2028-12' && /£250,000 round closes/i.test(r) && !/SEIS round/i.test(r) && /seed round/i.test(r) && /£1m to £1\.5m/.test(r), 'the two funding events are drawn largest: the £250,000 close (no longer called a SEIS round, owner 2 Dec) and the seed round');
    ok(/DEC 2026\s+Pre-sale opens\. Public launch 22 Feb 2027/.test(r), 'the first milestone is the pre-sale in December with the public launch on 22 February 2027 (owner, 2 Dec: "Pre-sale Dec, launch 22 Feb")');
    ok(g.key === 'Funding,Partners,Company, team, security' && g.kinds.split(',').every((k) => ['funding', 'partners', 'company'].includes(k)), 'coloured by kind, with a key: ' + g.key);
    ok(/<title>Vault-It · The five-minute pitch<\/title>/.test(html) && /private renting households in England/.test(html) && /ISO 27001 audit-ready target/.test(html) && !/ISO 27001 certification/.test(html) && /MAR 2027[^<]*<\/b><span>£250,000 round closes\. ISO 27001/.test(html), 'the five-minute deck keeps its name (the Alternate deck is the separate Claude Slides deck, owner 2 Dec 2026); the 2.7m card says private renting households; ISO 27001 is an audit-ready target, not certification');
    ok(/href="pitch\/Vault-It-five-minute-pitch-Dec-2026\.pdf" download/.test(html) && fs.existsSync(path.join(ROOT, 'site/pitch-eligent/pitch/Vault-It-five-minute-pitch-Dec-2026.pdf')), 'the PDF copy is linked and built');
    ok(/public launch/i.test(r) && /three letters of intent/i.test(r) && /first broker pilot signed/i.test(r) && /ISO 27001/.test(r) && /building society pilot/i.test(r) && /Partner Edition/.test(r) && /paid broker introductions/i.test(r) && /engineer or co-founder joins/i.test(r) && !/founder full time/i.test(r), 'the milestones are the plan\'s: launch, letters of intent, the pilots, ISO 27001, the Partner Edition, paid introductions, the engineer or co-founder in June');
    ok(/From April I go full time/.test(await p.evaluate(() => document.querySelector('.frame:has(#roadmap) .say').textContent)), 'the script gives the founder\'s own date as the plan has it: full time from April');
    ok(!/Vanta|Web Summit|trade ?mark/i.test(r), 'nothing pending or on hold is named on the roadmap (Vanta, Web Summit, the trade mark)');
    ok(/business plan v3/i.test(r) && /assume the round closes on time/i.test(r) && /Not regulated by the FCA\. Not financial advice\./i.test(r), 'it says it is the plan, that later dates assume the round closes on time, and carries the FCA line');
    ok(await p.evaluate(() => { const f = [...document.querySelectorAll('.frame > section')].map((s) => s.id); return f.indexOf('roadmap') === f.indexOf('proof') + 1 && f.indexOf('ask') === f.length - 1; }), 'the roadmap follows "where it is" and the ask is still last'); }
  // Slide 9: the two asks
  { const a = await txt(p, 'ask');
    ok(/£250,000 in ordinary shares, closing March 2027/.test(a) && !/under SEIS/i.test(a) && /March 2027/.test(a) && /32 months/.test(a) && !/at least 32/.test(a) && !/27 months/.test(a) && /advance assurance/i.test(a), 'ask one: £250,000 in ordinary shares, closing March 2027, at least 32 months in the base case (owner, 2 Dec: the Matt deck\'s wording, because SEIS relief does not help an investor outside the UK)');
    const uf = await p.evaluate(() => [...document.querySelectorAll('#ask [data-fund]')].map((e) => [e.dataset.fund, e.innerText]));
    const pct = uf.map((x) => x[0]).join('/'), sum = uf.reduce((s, x) => s + +(x[1].match(/£([\d,]+)/) || [0, '0'])[1].replace(/,/g, ''), 0);
    ok(pct === '63/10/9/5/13' && sum === 250000, 'use of funds is the plan\'s and adds to £250,000: ' + pct + ' = £' + sum);
    ok(/lead investor: £100,000 to £150,000, valuation to be agreed\./i.test(a) && /UK co-investors may be able to claim SEIS relief/.test(a) && /incorporated 3 December 2026, no\. 17616791/.test(a) && /in preparation with Cobble Accountants, not filed/.test(a) && !/Ordinary shares under SEIS/.test(a) && !/terms on request/i.test(a), 'the terms line: valuation agreed with the lead (owner, 19 Nov) and SEIS as the UK co-investors\' relief (the Matt deck\'s wording, owner 2 Dec)');
    ok(/One: £250,000 in ordinary shares, closing March 2027/.test(await p.evaluate(() => document.querySelector('.frame:has(#ask) .say').textContent)) && !/under SEIS/i.test(await p.evaluate(() => [...document.querySelectorAll('.say')].map((e) => e.textContent).join(' '))), 'the script makes the same offer as the slide');
    ok(await p.evaluate(() => { const sp = [...document.querySelectorAll('#ask span')].find((e) => e.textContent === 'red'); return !!sp && getComputedStyle(sp).color === 'rgb(200, 32, 42)'; }), 'the tagline red on the last slide is the brand red');
    ok(await p.evaluate(() => document.querySelectorAll('#ask .fund span').length === 0) && !/90-day/i.test(a) && !/income tax relief/i.test(a), 'the ask is thinned: no third column on the use of funds, no pilot sentence, no tax relief clause');
    { const c = await p.evaluate(() => { const cs = (q) => getComputedStyle(document.querySelector(q)); const lum = (rgb) => { const m = rgb.match(/\d+/g).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
        const dark = [...document.querySelectorAll('#ask *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && lum(getComputedStyle(e).color) < 0.35 && e.textContent.trim() !== 'red').map((e) => e.textContent.trim().slice(0, 30));
        return { bg: cs('#ask').backgroundColor, sam: cs('#sam').backgroundColor, h2: cs('#ask h2').color, kick: cs('#ask .kicker').color, foot: cs('#ask .foot').color, footOther: cs('#proof .foot').color, pct: cs('#ask .fund b').color, card: getComputedStyle(document.querySelector('#ask h3').parentElement).borderTopColor, dark: dark }; });
      ok(c.bg === c.sam && c.bg !== 'rgb(232, 197, 106)', 'the ask slide has the same dark background as the other slides, not gold (owner, 20 Nov): ' + c.bg);
      ok(c.h2 === 'rgb(232, 232, 232)' && c.kick === 'rgb(68, 192, 185)' && c.foot === c.footOther && c.pct === 'rgb(232, 197, 106)' && c.dark.length === 0, 'its text is recoloured for the dark background: white heading, teal kicker, gold figures, the standard footer, nothing dark on dark: ' + JSON.stringify(c));
      ok(c.card === 'rgb(201, 168, 76)', 'the ask-two card keeps a gold outline so it stands out: ' + c.card); }
    ok(/one introduction/i.test(a) && /mortgage broker/i.test(a) && /building society/i.test(a) && /debt charity/i.test(a), 'ask two: one introduction to a broker, building society or debt charity');
    ok(await p.evaluate(() => !!document.querySelector('#ask a[href="https://vault-it.co/demo-a"]')), 'the demo link is exactly https://vault-it.co/demo-a, on the last slide'); }
  // Clearer (owner, 20 Nov 2026: "make the deck more clear by removing superflous info"): fewer words on the slides, nothing asked for or required removed
  { const wc = await p.evaluate(() => [...document.querySelectorAll('.frame > section')].map((s) => [s.id, s.innerText.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length]));
    const tot = wc.reduce((a, x) => a + x[1], 0);
    ok(tot <= 970 && tot / wc.length <= 97 && wc.every((x) => x[1] <= 130), 'the ten slides carry 970 words or fewer (raised from 950 on 2 and 3 Dec 2026 for the v0.96 line and the paid-plan wording), none over 130, and fewer a slide than the nine-slide deck did (884 on nine, 98 a slide; 1,117 before the 20 Nov thinning): ' + tot + ' ' + wc.map((x) => x.join(':')).join(' '));
    ok(await p.evaluate(() => [...document.querySelectorAll('.frame > section')].every((s) => /Not regulated by the FCA\. Not financial advice\./i.test(s.innerText))), 'every slide still carries the FCA line');
    ok(await p.evaluate(() => document.querySelectorAll('#scale .card').length === 3) && /£36,500/.test(await txt(p, 'scale')), 'slide 3 has three tiles; the deposit figure sits in the 9.7 years tile'); }
  // The spoken script: one part per slide, five minutes
  { const say = await p.evaluate(() => [...document.querySelectorAll('.frame')].map((f) => ({ secs: +f.dataset.secs, words: ((f.querySelector('.say') || {}).textContent || '').trim().split(/\s+/).filter(Boolean).length })));
    const secs = say.reduce((s, x) => s + x.secs, 0), words = say.reduce((s, x) => s + x.words, 0);
    ok(say.every((x) => x.secs > 0 && x.words >= 20), 'every slide has its part of the script and a time budget: ' + JSON.stringify(say));
    ok(secs === 275, 'the script is budgeted at 4:35 with the team slide (4:20 before it), leaving 25 seconds of the five minutes for talking: ' + secs + 's');
    ok(words >= 520 && words <= 600, 'the script is a 4:35 read, 520 to 600 words: ' + words);
    ok(/4:35/.test(await p.evaluate(() => document.getElementById('nv-help').textContent)), 'the Notes help line gives the script\'s length as it now is');
    ok(say.every((x) => x.words / x.secs <= 2.5), 'no slide asks for more than 150 words a minute: ' + say.map((x) => Math.round(x.words / x.secs * 60)).join(' '));
    ok(await p.evaluate(() => [...document.querySelectorAll('.say')].every((e) => getComputedStyle(e).display === 'none')), 'the script never shows on the slides themselves'); }
  // brand marks
  { const w = await p.evaluate(() => { const h = document.querySelector('#cover h1'), sp = h && h.querySelector('span'); return h && sp ? { all: h.textContent, it: sp.textContent, col: getComputedStyle(sp).color, rest: getComputedStyle(h).color } : null; });
    ok(w && w.all === 'Vault-It' && w.it === '-It' && w.col === 'rgb(68, 192, 185)' && w.rest !== w.col, 'the wordmark draws "-It" in teal'); }
  { const t = await p.evaluate(() => { const out = {}; document.querySelectorAll('#cover h2 span').forEach((s) => { out[s.textContent] = getComputedStyle(s).color; }); return out; });
    ok(t.red === 'rgb(200, 32, 42)' && t.your === 'rgb(68, 192, 185)' && t.home === 'rgb(232, 197, 106)', 'the tagline fills: red dark red, your teal, home gold: ' + JSON.stringify(t)); }
  { const imgs = await p.evaluate(() => [...document.querySelectorAll('img')].map((i) => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, alt: i.hasAttribute('alt') })));
    ok(imgs.length >= 1 && imgs.every((i) => i.ok && i.alt), 'every image loads and has alt text: ' + JSON.stringify(imgs.filter((i) => !i.ok))); }
  { const gaps = await p.evaluate(() => [...document.querySelectorAll('.frame > section')].map((sec) => { const foot = sec.querySelector('.foot'); if (!foot) return [sec.id, -1]; const ft = foot.getBoundingClientRect().top; let low = 0; [...sec.children].forEach((c) => { if (c !== foot && !c.matches('video,.fade')) low = Math.max(low, c.getBoundingClientRect().bottom); }); return [sec.id, Math.round((ft - low) * 10) / 10]; }));
    ok(gaps.every((g) => g[1] >= 1), 'on every slide the content clears the footer line (phone page, fallback fonts included): ' + gaps.map((g) => g.join(':')).join(' ')); }
  { const over = await p.evaluate(() => [...document.querySelectorAll('.frame > section')].filter((s) => s.scrollHeight > 1081 || s.scrollWidth > 1921).map((s) => s.id + ' ' + s.scrollWidth + 'x' + s.scrollHeight));
    ok(over.length === 0, 'nothing spills out of a slide: ' + over.join(' ')); }
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll on a phone');
  { const small = await p.evaluate(() => { const out = []; document.querySelectorAll('.frame > section *').forEach((e) => { if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 24) out.push(e.closest('section').id + ':' + f + ':' + e.textContent.trim().slice(0, 24)); }); return out; });
    ok(small.length === 0, 'nothing on a slide is set under 24 px (of 1080): ' + small.slice(0, 6).join(' | ')); }
  ok(await p.evaluate(() => { const t = document.getElementById('turn'); return !!t && getComputedStyle(t).display !== 'none' && /sideways/i.test(t.textContent); }), 'a phone held upright is told to turn sideways and tap Present');

  // Notes on a phone: the script for the slide in view, no sideways scroll
  await p.evaluate(() => document.getElementById('nv-open').click());
  ok(await p.evaluate(() => document.body.classList.contains('notes') && getComputedStyle(document.getElementById('nv')).display !== 'none'), 'Notes opens the script panel');
  ok(/Pete Thickett/.test(await txt(p, 'nv-text')), 'the panel shows the cover\'s part of the script');
  { const say = await p.evaluate(() => document.querySelector('.frame:has(#proof) .say').textContent); { const all = await p.evaluate(() => [...document.querySelectorAll('.say')].map((e) => e.textContent).join(' ')); ok(!/27 months|£100,000|88%/.test(all) && /£118,000/.test(all) && /32 months/.test(all), 'the script uses the revised base case: £118,000 in year three, 32 months'); }
    ok(/16 accounts/.test(say) && /HexaTown/.test(say) && /trust centre/i.test(say) && !/\b26\b/.test(say) && !/seats are open/i.test(say), 'the script says 16 accounts and names the trust centre and HexaTown; the open seats are said once, on the team slide');
    ok(/7 November/.test(say) && /version 0\.96/.test(say), 'the script says what has moved since the 7 November pitch'); }
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll on a phone with Notes open');
  ok(misses.length === 0, 'every file the page asks for exists in the build: ' + misses.join(' '));

  // Laptop: Present, the timer and the keys
  p = await open(1280, 800);
  await p.click('#pv-open');
  const counter = () => p.evaluate(() => (document.querySelector('#pv-count') || {}).textContent.trim());
  ok(await p.evaluate(() => document.body.classList.contains('present')), 'Present turns on the one-slide view');
  ok(await counter() === '1 / ' + n, 'the counter reads 1 / ' + n + ': ' + await counter());
  await p.keyboard.press('n');
  ok(await p.evaluate(() => document.body.classList.contains('notes')), 'N opens Notes while presenting');
  { const fit = await p.evaluate(() => { const f = document.querySelector('.frame.on').getBoundingClientRect(), v = document.getElementById('nv').getBoundingClientRect(); return { fr: Math.round(f.right), fb: Math.round(f.bottom), vl: Math.round(v.left), vt: Math.round(v.top), w: Math.round(f.width) }; });
    ok((fit.fr <= fit.vl + 1 || fit.fb <= fit.vt + 1) && fit.w >= 600, 'the slide sits beside the script, not under it: ' + JSON.stringify(fit)); }
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('turn')).display === 'none'), 'no turn-sideways prompt on a laptop');
  ok(/finish it with 4:45 left/i.test(await txt(p, 'nv-goal')), 'the timer plans the script inside five minutes: ' + await txt(p, 'nv-goal'));
  ok(await txt(p, 'nv-timer') === '5:00', 'the timer starts at 5:00: ' + await txt(p, 'nv-timer'));
  await p.keyboard.press('ArrowRight'); ok(await counter() === '2 / ' + n, 'right arrow moves one slide');
  ok(/Meet Sam/.test(await txt(p, 'nv-text')), 'the script follows the slide');
  await p.waitForTimeout(1300);
  ok(/^4:5\d$/.test(await txt(p, 'nv-timer')), 'the timer runs from the first move off the cover: ' + await txt(p, 'nv-timer'));
  await p.keyboard.press('t');
  ok(await p.evaluate(() => document.getElementById('sam-keys').textContent.trim()) === 'August 2034', 'T flips the switch on the slide in view (Sam: £50 more)');
  await p.click('#sam [data-sam="min"]'); ok(await counter() === '2 / ' + n && await p.evaluate(() => document.getElementById('sam-keys').textContent.trim()) === 'August 2035', 'clicking a switch does not change slide');
  await p.keyboard.press('End'); ok(await counter() === n + ' / ' + n, 'End jumps to the last slide');
  await p.keyboard.press('n'); ok(!(await p.evaluate(() => document.body.classList.contains('notes'))), 'N closes Notes');
  await p.keyboard.press('Escape'); ok(!(await p.evaluate(() => document.body.classList.contains('present'))), 'Esc leaves the one-slide view');
  ok(p.errs.length === 0, 'no page errors on the laptop: ' + p.errs.join(' | '));

  // Two windows: the one with Notes drives the audience window
  { const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const me = await ctx.newPage(), room = await ctx.newPage();
    await room.goto(BASE + '/pitch-Eligent-five?present', { waitUntil: 'load' }); await me.goto(BASE + '/pitch-Eligent-five?present&notes', { waitUntil: 'load' }); await me.waitForTimeout(300);
    ok(await me.evaluate(() => document.body.classList.contains('notes')) && !(await room.evaluate(() => document.body.classList.contains('notes'))), '?notes opens the script in the presenter\'s window only');
    await me.keyboard.press('ArrowRight'); await me.keyboard.press('ArrowRight'); await room.waitForTimeout(400);
    ok(await room.evaluate(() => document.querySelector('.frame.on section').id) === 'scale', 'the audience window follows the presenter\'s window');
    await ctx.close(); }

  // Print: one slide a page, no controls, no script
  await p.emulateMedia({ media: 'print' });
  ok(await p.evaluate(() => ['nv', 'pv-bar'].every((id) => getComputedStyle(document.getElementById(id)).display === 'none') && getComputedStyle(document.querySelector('header')).display === 'none'), 'in print the controls and the script are hidden');
  await b.close(); srv.close(); fs.rmSync(DIST, { recursive: true, force: true });
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL:', e.message); process.exit(1); });
