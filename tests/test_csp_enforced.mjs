// Worker ENFORCES a Content-Security-Policy (script/connect/img/font/style/frame) that lists every outside host the app calls
// and no other (29 Nov 2026; it was report-only before). Run: node tests/test_csp_enforced.mjs
import fs from 'fs';
import worker from '../worker/index.mjs';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const env = { ASSETS: { fetch: async () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }) } };
for (const host of ['app.vault-it.co', 'vault-it.co']) {
  const res = await worker.fetch(new Request('https://' + host + '/'), env);
  const enf = res.headers.get('Content-Security-Policy') || '';
  ok(!res.headers.get('Content-Security-Policy-Report-Only'), host + ': no report-only header any more');
  for (const d of ['script-src', 'connect-src', 'img-src', 'font-src', 'style-src', 'frame-src']) ok(new RegExp('(^|; )' + d + ' ').test(enf), host + ': ' + d + ' is enforced');
  for (const d of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'"]) ok(enf.includes(d), host + ': still enforces ' + d);
  // form-action does not fall back to default-src, so it must be named (Aikido High, 7 Dec 2026): forms may only post to the site itself
  ok(/(^|; )form-action 'self'(;|$)/.test(enf), host + ": form-action 'self' is enforced");
}
const ro = (await worker.fetch(new Request('https://app.vault-it.co/'), env)).headers.get('Content-Security-Policy') || '';
const policyHosts = new Set([...ro.matchAll(/(?:https?|wss):\/\/([A-Za-z0-9.*-]+\.[a-z]{2,})/g)].map(m => m[1]));
// links the app opens or shows as text, never fetched or embedded, plus XML namespaces
const LINK_ONLY = ['www.w3.org', 'creativecommons.org', 'vault-it.co', 'app.vault-it.co', 'wa.me', 'www.linkedin.com', 'instagram.com', 'ptlive.my.canva.site', 'shibariumscan.io', 'buy.stripe.com', 'billing.stripe.com', 'auth.truelayer.com', 'www.ebay.co.uk', 'www.discogs.com'];
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const used = [...new Set([...html.matchAll(/https?:\/\/([A-Za-z0-9.-]+\.[a-z]{2,})/g)].map(m => m[1]))].filter(h => !LINK_ONLY.includes(h));
const missing = used.filter(h => !policyHosts.has(h));
ok(missing.length === 0, 'every host the app calls is in the enforced policy' + (missing.length ? ' — missing: ' + missing.join(', ') : ''));
const privacy = html.slice(html.indexOf('function showPrivacy'), html.indexOf('function showTerms'));
const extra = [...policyHosts].filter(h => !used.includes(h) && !['fonts.gstatic.com', '*.gstatic.com'].includes(h));   // *.gstatic.com: where Google's favicon links redirect
ok(extra.length === 0, 'the policy names no host the app does not use' + (extra.length ? ' — extra: ' + extra.join(', ') : ''));
ok(/Google Fonts/.test(html), 'fonts.gstatic.com is Google Fonts (named in the privacy notice)');
const img = (/(?:^|; )img-src ([^;]*)/.exec(ro) || [])[1] || '';
ok(/https:\/\/\*\.gstatic\.com/.test(img) && /https:\/\/www\.google\.com/.test(img), 'img-src allows Google favicons and the gstatic hosts they redirect to (bank and ticker logos)');
ok(/https:\/\/api\.openverse\.org/.test(img), 'img-src allows Openverse thumbnails (photo search, and photos already saved on items)');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
