// Public "Delete your account" page (owner, 8 Dec 2026; Google Play asks for one): vault-it.co/delete-account.
//   1. the site build writes delete-account.html, the Worker serves it at /delete-account, and it is in the sitemap
//   2. who it is for, the two ways (in the app: Settings > Danger zone steps from the real UI; by email to hello@vault-it.co with the subject), the one-month reply time
//   3. what is deleted and what is kept comes from the Privacy notice; it carries the OWNER TO CONFIRM comments and no invented retention
//   4. FCA line, registered office, links to /privacy; /privacy, /terms and the landing footer link here
//   5. the steps match the app's own labels (src/app), 390 and 1100 px Night and Daylight: no sideways scroll, no page errors, no em or en dashes
// Run: node tests/test_delete_account_page.js
require('./lib/vi');
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), http = require('http');
const { ROOT } = require('./lib/vi');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'vi-del-'));
  let built = true; try { cp.execFileSync('node', [path.join(ROOT, 'tools/build_site.js')], { env: Object.assign({}, process.env, { SITE_OUT: out }), stdio: 'pipe' }); } catch (e) { built = false; }
  const F = path.join(out, 'landing', 'delete-account.html');
  const { route } = await import(path.join(ROOT, 'worker/index.mjs'));
  const r = route('vault-it.co', '/delete-account');
  ok(built && fs.existsSync(F) && r.file === '/landing/delete-account.html' && r.site === 'landing' && !r.notFound, '1 built and served at vault-it.co/delete-account (' + r.file + ')');
  ok(/<loc>https:\/\/vault-it\.co\/delete-account<\/loc>/.test(fs.readFileSync(path.join(out, 'landing', 'sitemap.xml'), 'utf8')), '1 in the sitemap');
  if (!fs.existsSync(F)) { console.log('FAILURES ' + fails); process.exit(1); }
  const h = fs.readFileSync(F, 'utf8'), vis = h.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
  ok(/<title>Delete your Vault-It account · Vault-It<\/title>/.test(h) && /canonical" href="https:\/\/vault-it\.co\/delete-account"/.test(h) && !/noindex/.test(h), '2 title, canonical, indexable');
  ok(/anyone with a Vault-It account/.test(vis) && /run by Vault-It Ltd, a company registered in England and Wales, company number 17616791, registered office 116 Cannon Street, Lincoln LN2 5EF\. We are the controller/.test(vis) && !/PT Live Design|Thickett|A57/.test(h.replace(/© 2026 PT Live Design\. All rights reserved\./,'')), '2 says who it is for and names the controller exactly as the Privacy notice does, with no personal name and no PT Live Design controller wording');
  const app = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const label of ['Delete my account permanently', 'Danger zone', 'Download my data first', 'Delete everything']) ok(app.includes(label) && vis.includes(label), '5 step label matches the app: ' + label);
  ok(/cancels any monthly or yearly plan you pay for on the web straight away/.test(vis) && /nothing is deleted/.test(vis) && /not refunded automatically/.test(vis) && /Google Play and we cannot cancel it/.test(vis), '2 says what happens to a plan, web and Google Play');
  ok(/mailto:hello@vault-it\.co\?subject=Delete%20my%20account/.test(h) && /subject <strong>Delete my account<\/strong>/.test(vis) && /email address you signed up with/.test(vis), '2 email route: from the sign-up address, subject Delete my account');
  ok(/within one month/.test(vis) && /Under UK GDPR[^']*we will reply within one month/.test(app), '2 reply time is one month, as the Privacy notice says');
  ok(/clear out within days/.test(vis) && /these clear out within days/.test(app), '3 retention matches the Privacy notice (backups and logs clear within days)');
  ok((h.match(/OWNER TO CONFIRM/g) || []).length >= 1 && !/\b\d+ days\b/.test(vis), '3 OWNER TO CONFIRM comments present, no invented day counts');
  ok(/Not regulated by the FCA\. Not financial advice\./.test(h) && /Registered office: 116 Cannon St, Lincoln, LN2 5EF/.test(h) && /href="\/privacy"/.test(h), '4 FCA line, registered office, link to the Privacy notice');
  ok(/href="\/delete-account"/.test(fs.readFileSync(path.join(out, 'landing', 'privacy.html'), 'utf8')) && /href="\/delete-account"/.test(fs.readFileSync(path.join(ROOT, 'landing.html'), 'utf8')), '4 the privacy page footer and the landing footer link here');
  ok(!/[—–]|&mdash;|&ndash;/.test(vis), '5 no em or en dashes');
  const srv = http.createServer((q, s) => { const rr = route('vault-it.co', q.url.split('?')[0]); const f = rr.file ? path.join(out, rr.file) : null;
    if (!f || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': f.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8' }); fs.createReadStream(f).pipe(s); });
  await new Promise(x => srv.listen(0, '127.0.0.1', x)); const BASE = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch();
  for (const [w, theme] of [[390, 'dark'], [1100, 'light'], [390, 'light'], [1100, 'dark']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 844 }, colorScheme: theme }); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(e.message)); await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, rt => rt.abort());
    await pg.goto(BASE + '/delete-account'); await pg.waitForTimeout(400);
    const m = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h1: (document.querySelector('h1') || {}).textContent }));
    ok(m.sw <= m.cw && !errs.length && m.h1 === 'Delete your Vault-It account', '5 ' + w + 'px ' + theme + ': no sideways scroll, no page errors (' + m.sw + '/' + m.cw + ')');
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
