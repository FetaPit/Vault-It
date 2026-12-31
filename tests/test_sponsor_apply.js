// The sponsored-membership form end to end: the built /apply page, the sponsor-apply function, migration 023 on a real Postgres.
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), http = require('http');
const esbuild = require('esbuild'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL ' + m); } };
(async () => {
  const { PGlite } = await import('@electric-sql/pglite'); const db = new PGlite();
  await db.exec('create role anon nologin; create role authenticated nologin; create role service_role nologin;');
  const sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/023_sponsor_applications.sql'), 'utf8');
  await db.exec(sql); await db.exec(sql);
  for (const role of ['anon', 'authenticated']) for (const q of ['select * from public.sponsor_applications', "select public.sponsor_apply('a@b.co','A','{}','v')"]) {
    let denied = false; try { await db.exec(`set role ${role}; ${q}`); } catch (e) { denied = true; } await db.exec('reset role'); ok(denied, role + ' refused: ' + q);
  }
  let src = fs.readFileSync(path.join(ROOT, 'supabase/functions/sponsor-apply/index.ts'), 'utf8').replace(/import \{ createClient \} from [^\n]+\n/, 'const createClient=globalThis.__createClient;\n');
  const js = esbuild.transformSync(src, { loader: 'ts', format: 'cjs' }).code;
  let hits = 0, limit = 1e9; const keys = [];
  globalThis.__createClient = () => ({ rpc: async (fn, a) => {
    if (fn === 'rate_hit') keys.push(a.p_key);
    if (fn === 'rate_hit') return { data: [{ allowed: ++hits <= limit, retry_after: 9 }], error: null };
    try { await db.query('select public.sponsor_apply($1,$2,$3,$4)', [a.p_email, a.p_first_name, JSON.stringify(a.p_answers), a.p_privacy_version]); return { data: null, error: null }; } catch (e) { return { data: null, error: { message: e.message } }; }
  } });
  let handler; globalThis.Deno = { env: { get: (k) => (k === 'TURNSTILE_SECRET' ? 'test-secret' : undefined) }, serve: (h) => { handler = h; } };
  new Function('require', 'module', 'exports', js)(require, { exports: {} }, {});
  const call = async (body) => { const r = await handler(new Request('http://x/sponsor-apply', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) })); return { s: r.status, b: await r.json() }; };

  const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-'));
  cp.execFileSync('node', [path.join(ROOT, 'tools/build_site.js')], { env: { ...process.env, SITE_OUT: OUT }, stdio: 'ignore' });
  const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (!/\.\w+$/.test(p)) p += '.html'; const f = path.join(OUT, 'landing', p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  let sent;
  for (const [w, scheme] of [[390, 'dark'], [1100, 'light']]) {
    sent = undefined; const page = await browser.newPage({ viewport: { width: w, height: 900 }, colorScheme: scheme }); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/functions/v1/sponsor-apply', async (route) => { sent = route.request().postDataJSON(); const r = await call(sent); await route.fulfill({ status: r.s, contentType: 'application/json', body: JSON.stringify(r.b), headers: { 'access-control-allow-origin': '*' } }); });
    await page.route(/fonts\.g/, (r) => r.abort());
    await page.goto(base + '/apply');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ': no sideways scroll');
    const text = (await page.innerText('body')).replace(/\s+/g, ' ');
    ok(/Not regulated by the FCA\. Not financial advice\./.test(text) && /does not guarantee a place/.test(text) && /12 months/.test(text) && !/—|PT Live/.test(text), w + ': FCA line, no promise, retention, no PT Live');
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/apply-${scheme}-${w}.png`, fullPage: true });
    await page.click('button[type=submit]'); ok(!sent, 'nothing is sent with required answers missing');
    await page.fill('#first', 'Sam'); await page.fill('#email', `sam${w}@example.com`); await page.check('#adult');
    for (const n of ['home', 'goal', 'when', 'pay', 'debt', 'saved', 'track', 'often', 'feedback', 'priority', 'time', 'monthly']) await page.check(`input[name=${n}] >> nth=0`);
    await page.check('input[name=tried] >> nth=0');
    for (const i of [0, 1, 2]) await page.click(`input[name=hard] >> nth=${i}`);
    ok(await page.locator('input[name=hard]:checked').count() === 2, 'at most two picks');
    ok(/up to 2 years/.test(text) && /no cost to you/.test(text) && /how motivated/.test(text), w + ': says what a place gives and how places are chosen');
    await page.click('button[type=submit]'); await page.waitForSelector('#done:not([hidden])', { timeout: 5000 }).catch(() => ok(false, w + ': the thank-you shows'));
    ok(!errors.length, w + ': no page errors ' + errors.join());
    await page.close();
  }
  const rows = (await db.query('select * from public.sponsor_applications order by email')).rows;
  ok(rows.length === 2 && rows[0].first_name === 'Sam' && rows[0].answers.hard.length === 2 && rows[0].privacy_version === 'apply-2026-12-31', 'both applications are stored');
  const good = sent;
  ok((await call(good)).s === 200 && (await db.query('select count(*)::int n from public.sponsor_applications')).rows[0].n === 2, 'a repeat answers the same and adds nothing');
  for (const [m, b] of [['under 18', { ...good, adult: false }], ['bad email', { ...good, email: 'x' }], ['made-up option', { ...good, answers: { ...good.answers, pay: 'lots' } }], ['extra key', { ...good, answers: { ...good.answers, health: 'x' } }], ['three picks', { ...good, answers: { ...good.answers, hard: ['No clear plan', 'Irregular income', 'Debt payments'] } }], ['inherited key', { ...good, answers: { ...good.answers, constructor: 'x' } }], ['proto key', JSON.stringify(good).replace('"answers":{', '"answers":{"__proto__":"x",')], ['no motivation answers', { ...good, answers: { ...good.answers, priority: undefined } }], ['made-up tried', { ...good, answers: { ...good.answers, tried: ['x'] } }], ['junk', 'nope']]) ok((await call(b)).s === 400, 'refused: ' + m);
  await db.query("update public.sponsor_applications set created_at = now() - interval '13 months' where email = 'sam390@example.com'");
  await call({ ...good, email: 'new@example.com' });
  ok((await db.query("select count(*)::int n from public.sponsor_applications where email = 'sam390@example.com'")).rows[0].n === 0, 'answers older than 12 months are deleted');
  keys.length = 0; await call({ ...good, captchaToken: '' }); ok(keys.some((k) => k.startsWith('apply-all-notoken:')) && !keys.some((k) => k.startsWith('apply-all:')), 'sends without the human check use their own bucket');
  limit = 0; ok((await call(good)).s === 429, 'rate limited');
  ok(/Cloudflare/.test(fs.readFileSync(path.join(OUT, 'landing/apply.html'), 'utf8').split('How we use your answers')[1]) && /IP address/.test(fs.readFileSync(path.join(OUT, 'landing/apply.html'), 'utf8')), 'the page names Cloudflare and the IP address use');
  ok(fs.readFileSync(path.join(OUT, 'landing/sitemap.xml'), 'utf8').includes('https://vault-it.co/apply'), 'sitemap lists the form');
  await browser.close(); srv.close(); fs.rmSync(OUT, { recursive: true, force: true });
  console.log(bad ? 'FAILURES ' + bad : 'ok'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e.message); process.exit(1); });
