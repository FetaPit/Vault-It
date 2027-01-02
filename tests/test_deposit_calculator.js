// vault-it.co/house-deposit-calculator: published and linked, search words, the sum, month-end dates, the Keys date card, the house stills, nothing sent or stored.
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), http = require('http');
const ROOT = path.join(__dirname, '..'), OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'dep-')), SLUG = 'house-deposit-calculator', URL_ = 'https://vault-it.co/' + SLUG;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL ' + m); } else console.log('ok   ' + m); };
cp.execFileSync('node', [path.join(ROOT, 'tools', 'build_site.js')], { env: { ...process.env, SITE_OUT: OUT }, stdio: 'ignore' });
const LAND = path.join(OUT, 'landing'), read = f => { try { return fs.readFileSync(path.join(LAND, f), 'utf8'); } catch { return ''; } };
const g = read(SLUG + '.html');
const done = () => { fs.rmSync(OUT, { recursive: true, force: true }); console.log(bad ? 'FAILURES ' + bad : 'ALL PASSED'); process.exit(bad ? 1 : 0); };
ok(!!g, 'the page is published'); if (!g) done();
ok(/<title>House deposit calculator/.test(g) && /name="description" content="[^"]*house deposit calculator/i.test(g) && /<h1>House deposit calculator/.test(g), 'title, description and H1 use the search words');
ok(g.includes('<link rel="canonical" href="' + URL_ + '">'), 'canonical');
ok(read('sitemap.xml').includes(URL_) && read('llms.txt').includes(URL_), 'sitemap and llms.txt list it');
ok(read('index.html').includes('href="/' + SLUG + '"') && read('guides/budgeting-without-connecting-your-bank.html').includes('href="/' + SLUG + '"'), 'linked from the home page and the bank guide');
ok([...g.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].every(m => JSON.parse(m[1])), 'structured data parses');
const text = g.replace(/<(script|style).*?<\/\1>/gs, ' ').replace(/<head>.*?<\/head>/s, ' ').replace(/<header.*?<\/header>/s, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok(/multiply the home price by the deposit percentage/i.test(text.split(' ').slice(0, 60).join(' ')), 'the answer opens the page');
ok(/Last updated \d+ \w+ 20\d\d/.test(text), 'a visible last updated date');
ok(text.includes('Not regulated by the FCA. Not financial advice.') && /17616791/.test(text), 'FCA line and the Vault-It Ltd footer');
ok(text.includes('not the day you get your keys'), 'the card cannot be read as the day they get keys');
ok(/estimate/i.test(text) && ['interest', 'price', 'Lifetime ISA', 'legal'].every(w => text.includes(w)), 'says it is an estimate and what it leaves out');
ok(!/—|PT Live|\bsecure\b|guarantee/i.test(text) && !/—/.test(g), 'house copy rules');
ok((g.match(/Start 30 days free/g) || []).length === 1, 'one "Start 30 days free" button');
ok(!/fetch\(|XMLHttpRequest|sendBeacon|localStorage\.setItem|sessionStorage|document\.cookie|gtag|analytics/.test(g), 'no code that sends, stores or tracks');
const MIME = { '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; if (!path.extname(u)) u += '.html'; const f = path.join(LAND, u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch();
  const open = async (now, o = {}) => {
    const c = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, colorScheme: o.theme || 'dark', timezoneId: 'Europe/London' }), p = await c.newPage(); p.reqs = []; p.errs = [];
    p.on('request', r => p.reqs.push(r)); p.on('pageerror', e => p.errs.push(e.message));
    await c.route(/^https:/, r => r.abort());
    if (now) await p.clock.setFixedTime(new Date(now));
    await p.goto(base + '/' + SLUG); return p;
  };
  const fill = async (p, v) => { for (const k of ['price', 'dep', 'saved', 'monthly', 'extra']) if (k in v) await p.fill('#dc-' + k, String(v[k])); };
  const t = (p, s) => p.locator(s).innerText().then(x => x.replace(/\s+/g, ' ').trim());
  let p = await open('2027-01-02T12:00:00');
  ok(await p.$$eval('#calc input:not([type=radio])', e => e.length === 5 && e.every(i => !i.value && !/\d/.test(i.placeholder))), 'five boxes, nothing pre-filled and no example figures in them');
  ok(!/\b20\d\d\b/.test(await t(p, '#kd-date')), 'no date before the visitor types');
  // 250,000 at 10% = 25,000; 5,000 saved; 20,000 / 500 = 40 months: January 2027 + 40 = May 2030
  await fill(p, { price: '£250,000', dep: '10', saved: '5,000', monthly: '500' });
  ok(await t(p, '#kd-date') === 'May 2030', 'golden date: ' + await t(p, '#kd-date'));
  const sum = await t(p, '#kd-sum'); ok(/£25,000/.test(sum) && /£20,000/.test(sum) && /3 years and 4 months/.test(sum), 'shows the deposit, what is left and how long: ' + sum);
  ok(await p.locator('#kd-more').isHidden(), 'nothing about saving more until they ask');
  await fill(p, { extra: 300 });   // 20,000 / 800 = 25 months: February 2029, 15 sooner
  const more = await t(p, '#kd-more'); ok(/£800 a month/.test(more) && /February 2029/.test(more) && /1 year and 3 months sooner/.test(more), 'save more: ' + more);
  ok(await t(p, '#kd-date') === 'May 2030', 'the main date stays put');
  await fill(p, { extra: 1 }); ok(/same month/.test(await t(p, '#kd-more')), 'too little to move the month says so');
  ok(/20%/.test(await t(p, '#hb-note')) && /house-0-/.test(await p.getAttribute('#hb-img', 'src')), '20% saved: the empty plot, not a stage they have not reached');
  for (const [s, n] of [['6250', 25], ['12499', 25], ['12500', 50], ['18750', 75], ['24999', 75], ['25000', 100], ['90000', 100]]) { await fill(p, { saved: s }); ok((await p.getAttribute('#hb-img', 'src')).includes('house-' + n + '-'), 'saved ' + s + ' shows stage ' + n); }
  ok(await p.evaluate(async () => { const i = document.getElementById('hb-img'); await i.decode(); return i.naturalWidth > 600; }), 'the picture loads');
  ok(/already/i.test(await t(p, '#kd-sum')) && !/20\d\d/.test(await t(p, '#kd-date')), 'target already met: no future date');
  await fill(p, { saved: '24999' }); ok(!/100%/.test(await t(p, '#hb-note')), 'never rounds up to 100%');
  // pounds instead of a percentage
  await p.check('#dc-mode-amt'); ok(await p.inputValue('#dc-dep') === '', 'switching to pounds clears the box, so 10% is never read as £10');
  await fill(p, { price: '', dep: '30000', saved: '0', monthly: '1000', extra: '' }); ok(await t(p, '#kd-date') === 'July 2029', 'deposit amount works without a price: ' + await t(p, '#kd-date'));
  await fill(p, { price: '20000' }); ok(/more than the home price/i.test(await t(p, '#kd-sum')), 'a deposit above the price is questioned');
  // bad input never gives a date
  await p.check('#dc-mode-pct');
  for (const [v, m] of [[{ price: 'abc' }, 'words'], [{ price: '-5' }, 'negative'], [{ dep: '0' }, 'zero percent'], [{ dep: '120' }, 'over 100 percent'], [{ monthly: '0' }, 'no monthly saving'], [{ monthly: '1e9' }, 'scientific'], [{ monthly: '0.01' }, 'centuries away'], [{ price: '<img src=x onerror=alert(1)>' }, 'markup'], [{ saved: '' }, 'saved left blank'], [{ price: '250.000' }, 'a dot for thousands'], [{ monthly: '1,5' }, 'a comma for pence']]) {
    await fill(p, { price: '250000', dep: '10', saved: '5000', monthly: '500', extra: '', ...v }); const d = await t(p, '#kd-date'), s = await t(p, '#kd-sum'); ok(!/\d{4}/.test(d) && s.length > 10 && !/NaN|Infinity|undefined/.test(d + s), 'no date for ' + m + ': ' + s); }
  // the wrong unit in a box is questioned, never read as the other one
  const unit = async (v, m) => { await fill(p, { price: '250000', dep: '10', saved: '5000', monthly: '500', extra: '', ...v }); const d = await t(p, '#kd-date'); ok(d === 'Check your figures', 'wrong unit: ' + m + ': ' + d); };
  await unit({ dep: '£50' }, 'pounds in the percentage box'); await unit({ saved: '10%' }, 'a percentage in the saved box');
  await p.check('#dc-mode-amt'); await unit({ dep: '10%' }, 'a percentage in the amount box'); await p.check('#dc-mode-pct');
  await fill(p, { price: '250000', dep: '10%', saved: '£5,000', monthly: '£500' }); ok(await t(p, '#kd-date') === 'May 2030', 'the right symbol in each box is fine');
  await fill(p, { price: '250000', dep: '10', saved: '0', monthly: '500', extra: 'abc' }); ok(!/20\d\d/.test(await p.locator('#kd-more').innerText()) , 'bad extra gives no second date');
  // pennies: 0.1 + 0.2 style sums must not add a month. £333.30 x 30 = £9,999
  await fill(p, { price: '99990', dep: '10', saved: '0', monthly: '333.30', extra: '' }); ok(/2 years and 6 months/.test(await t(p, '#kd-sum')), 'pennies do not add a month: ' + await t(p, '#kd-sum'));
  ok(p.errs.length === 0, 'no page errors ' + p.errs[0]);
  ok(p.reqs.every(r => r.method() === 'GET' && (r.url().startsWith(base) || /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(r.url())) && !/25000|99990|333/.test(r.url())), 'only page files and the fonts are asked for, never a figure');
  ok(await p.evaluate(() => localStorage.length + sessionStorage.length === 0 && !document.cookie), 'nothing stored on the device');
  await p.context().close();
  // (UK time; 21:30 UTC is still the same day in summer)
  // month ends: the app once slipped a month here. One month on from 31 January is February, never March.
  const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  for (const d of ['2027-01-29', '2027-01-30', '2027-01-31', '2028-01-31', '2027-03-31', '2027-05-31', '2027-08-31', '2027-10-31', '2027-12-29', '2027-12-30', '2027-12-31', '2028-02-29']) {
    for (const at of ['T00:05:00Z', 'T21:30:00Z']) { p = await open(d + at); const y = +d.slice(0, 4), m = +d.slice(5, 7) - 1, got = [];
      for (const n of [1, 2, 4, 6, 11, 13]) { await fill(p, { price: n * 10000, dep: 10, saved: 0, monthly: 1000, extra: '' }); const i = m + n, want = M[i % 12] + ' ' + (y + Math.floor(i / 12)), g1 = await t(p, '#kd-date'); if (g1 !== want) got.push(n + ' months: ' + g1 + ', want ' + want); }
      ok(!got.length, 'clock ' + d + at + ' ' + got.join('; ')); await p.context().close(); }
  }
  for (const theme of ['dark', 'light']) for (const w of [320, 390, 1100]) {
    p = await open('2027-01-02T12:00:00', { w, theme }); await fill(p, { price: 1234567, dep: 12.5, saved: 1234, monthly: 1234.5, extra: 99 });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways scroll ' + theme + ' ' + w);
    ok((await p.getAttribute('#hb-img', 'src')).includes(theme === 'light' ? '-day' : '-night'), 'the still matches ' + theme);
    ok(await p.$$eval('#calc input:not([type=radio])', e => e.every(i => i.offsetHeight >= 44 && parseFloat(getComputedStyle(i).fontSize) >= 16 && i.labels.length === 1)), 'boxes are thumb size, labelled and do not zoom an iPhone');
    await p.context().close();
  }
  ok(fs.readdirSync(path.join(LAND, 'img', 'deposit')).every(f => fs.statSync(path.join(LAND, 'img', 'deposit', f)).size < 60 * 1024), 'every picture is under 60 KB');
  await b.close(); srv.close(); done();
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
