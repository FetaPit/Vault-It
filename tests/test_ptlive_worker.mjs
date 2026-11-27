// The Worker's fetch() for ptlive.design: https redirect, www redirect, security headers, vcard type, 404 inside its own folder.
// Run: bash scripts/run-tests.sh test_ptlive_worker
import worker from '../worker/index.mjs';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const files = { '/ptlive/index.html': 'home', '/ptlive/chrisbowsercopy.html': 'card', '/ptlive/chrisbowsercopy/chris-bowser.vcf': 'BEGIN:VCARD', '/ptlive/404.html': 'nf' };
const env = { ASSETS: { fetch: async (req) => { const p = new URL(req.url).pathname; return files[p] ? new Response(files[p], { status: 200 }) : new Response('', { status: 404 }); } } };
const get = (u, m = 'GET') => worker.fetch(new Request(u, { method: m, redirect: 'manual' }), env);
let r = await get('http://ptlive.design/chrisbowsercopy?x=1');
ok(r.status === 301 && r.headers.get('location') === 'https://ptlive.design/chrisbowsercopy?x=1', 'plain http redirects to https');
r = await get('https://www.ptlive.design/chrisbowsercopy');
ok(r.status === 301 && r.headers.get('location') === 'https://ptlive.design/chrisbowsercopy', 'www redirects to the bare domain, keeping the path');
r = await get('http://www.ptlive.design/');
ok(r.status === 301, 'plain http on www redirects too');
r = await get('https://ptlive.design/');
ok(r.status === 200 && await r.text() === 'home', 'home serves');
ok(r.headers.get('strict-transport-security') && r.headers.get('x-content-type-options') === 'nosniff' && /frame-ancestors 'none'/.test(r.headers.get('content-security-policy')) && !r.headers.get('x-robots-tag'), 'security headers, and indexable on the production host');
ok(r.headers.get('cache-control') === 'no-cache', 'html is never stale');
r = await get('https://ptlive.design/chrisbowsercopy/chris-bowser.vcf');
ok(r.status === 200 && /text\/vcard/.test(r.headers.get('content-type')), 'the contact file is served as text/vcard');
r = await get('https://ptlive.design/nope');
ok(r.status === 404 && r.headers.get('content-type').startsWith('text/html'), 'unknown path is a 404 page');
r = await get('https://ptlive.design/', 'POST');
ok(r.status === 405, 'only GET and HEAD');
r = await get('https://ptlive.design/chrisbowsercopy/%2e%2e/app');
ok(r.status === 404, 'encoded dot segments are refused');
console.log(fails ? `FAILURES ${fails}` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
