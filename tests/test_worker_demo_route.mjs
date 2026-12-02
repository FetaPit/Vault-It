// vault-it.co/demo-a is the live demo link (owner, 8 Nov 2026). Since 2 Dec 2026 the demo has its own address, so a browser that holds
// someone's own data on app.vault-it.co can never be the one that opens it: vault-it.co/demo-a and app.vault-it.co/demo-a send the visitor
// on (302) to https://demo.vault-it.co/ (the Sam sample), demo.vault-it.co serves the app with the app's own headers, and a preview host
// keeps a same-host route (/demo-a -> /?demo=sam) so a preview can be checked. Run: node tests/test_worker_demo_route.mjs
import fs from 'fs';
import worker, { route } from '../worker/index.mjs';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const env = { ASSETS: { fetch: async () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }) } };
const go = async (u) => worker.fetch(new Request(u), env);

for (const p of ['/demo-a', '/demo-a/']) {
  const r = await go('https://vault-it.co' + p);
  ok(r.status === 302 && r.headers.get('Location') === 'https://demo.vault-it.co/', 'vault-it.co' + p + ' → 302 to demo.vault-it.co (' + r.status + ' ' + r.headers.get('Location') + ')');
}
const www = await go('https://www.vault-it.co/demo-a');
ok(www.status === 301 && www.headers.get('Location') === 'https://vault-it.co/demo-a', 'www.vault-it.co/demo-a → 301 to the bare domain first (' + www.headers.get('Location') + ')');
const http = await go('http://vault-it.co/demo-a');
ok(http.status === 301 && http.headers.get('Location') === 'https://vault-it.co/demo-a', 'plain http → https first');
const prev = await go('https://vault-it-abc.pete.workers.dev/landing/demo-a');
ok(prev.status === 302 && prev.headers.get('Location') === 'https://vault-it-abc.pete.workers.dev/?demo=sam', 'preview host: /landing/demo-a → the Sam demo on the same host (' + prev.headers.get('Location') + ')');
const prev2 = await go('https://vault-it-abc.pete.workers.dev/demo-a');
ok(prev2.status === 302 && prev2.headers.get('Location') === 'https://vault-it-abc.pete.workers.dev/?demo=sam', 'preview host: /demo-a → the Sam demo on the same host');
// app.vault-it.co/demo-a (owner, 11 Nov 2026: "Yes, add it"): the same link typed on the app host opens the demo too.
for (const p of ['/demo-a', '/demo-a/']) {
  const r = await go('https://app.vault-it.co' + p);
  ok(r.status === 302 && r.headers.get('Location') === 'https://demo.vault-it.co/', 'app.vault-it.co' + p + ' → 302 to demo.vault-it.co (' + r.status + ' ' + r.headers.get('Location') + ')');
}
const appHttp = await go('http://app.vault-it.co/demo-a');
ok(appHttp.status === 301 && appHttp.headers.get('Location') === 'https://app.vault-it.co/demo-a', 'app host: plain http → https first (' + appHttp.status + ' ' + appHttp.headers.get('Location') + ')');
ok(route('app.vault-it.co', '/demo-ab').file === '/app/demo-ab.html' && route('app.vault-it.co', '/demo-a/x').file === '/app/demo-a/x.html' && route('app.vault-it.co', '/landing/demo-a').file === '/app/landing/demo-a.html', 'app host: only the exact path redirects');
ok(route('app.vault-it.co', '/').file === '/app/index.html' && route('app.vault-it.co', '/version.json').file === '/app/version.json' && route('app.vault-it.co', '/recover').file === '/app/recover.html', 'app host: the app, version.json and recover are untouched');
ok(route('vault-it.co', '/demo-ab').file === '/landing/demo-ab.html' && route('vault-it.co', '/demo-a/x').file === '/landing/demo-a/x.html', 'only the exact path redirects');
ok(route('vault-it.co', '/pitch-Eligent').file === '/landing/pitch-Eligent.html', 'the pitch deck route is untouched');
// demo.vault-it.co (owner, 2 Dec 2026: "yes queue and build demo.vault-it.co"): the app's own files, the app's own headers.
const seen = []; const env2 = { ASSETS: { fetch: async (rq) => { seen.push(new URL(rq.url).pathname); return new Response('<html>app</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }); } } };
const dm = await worker.fetch(new Request('https://demo.vault-it.co/'), env2);
const ap = await worker.fetch(new Request('https://app.vault-it.co/'), env2);
ok(dm.status === 200 && seen[0] === '/app/index.html', 'demo.vault-it.co/ serves the app index from /app (' + dm.status + ' ' + seen[0] + ')');
const hd = (r) => [...r.headers.entries()].filter(([k]) => k !== 'date').sort().map(([k, v]) => k + ': ' + v).join('\n');
ok(hd(dm) === hd(ap) && !!dm.headers.get('Content-Security-Policy') && dm.headers.get('X-Robots-Tag') === null, 'demo host: the same security headers as the app host');
ok(route('demo.vault-it.co', '/version.json').file === '/app/version.json' && route('demo.vault-it.co', '/recover').file === '/app/recover.html', 'demo host: version.json and the app pages are the app\'s');
ok(route('demo.vault-it.co', '/demo-a').redirect === undefined && route('demo.vault-it.co', '/demo-a').demo === undefined, 'demo host: /demo-a is not redirected again (no loop)');
const dh = await worker.fetch(new Request('http://demo.vault-it.co/'), env2);
ok(dh.status === 301 && dh.headers.get('Location') === 'https://demo.vault-it.co/', 'demo host: plain http → https (' + dh.status + ' ' + dh.headers.get('Location') + ')');
const dmo = await worker.fetch(new Request('https://demo.vault-it.co/', { method: 'POST' }), env2);
ok(dmo.status === 405, 'demo host: only GET and HEAD');
ok(route('demo.vault-it.co.', '/').file === '/app/index.html', 'demo host: a trailing dot is the same host');
ok(route('demo.vault-it.co', '/landing/').file === '/app/landing/index.html', 'demo host: never the landing folder');
const cfg = fs.readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
ok(/"pattern":\s*"demo\.vault-it\.co",\s*"custom_domain":\s*true/.test(cfg), 'wrangler.jsonc has the demo.vault-it.co custom domain route');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
