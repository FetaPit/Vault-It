// Digital Asset Links for the Android app (Google Play, Trusted Web Activity). The app host serves
// /.well-known/assetlinks.json from the Worker: 200, JSON, package co.vaultit.app, no redirect, short cache.
// The landing host must not serve it (404); the stub ASSETS below answers 200 to everything, so a 404 can only come from the Worker.
// The SHA-256 list stays empty until the first upload to Play (docs/play/README.md, android/README.md); any entry must be AA:BB:...:FF.
// Run: node tests/test_worker_assetlinks.mjs
import worker from '../worker/index.mjs';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const env = { ASSETS: { fetch: async () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }) } };
const go = (u, init) => worker.fetch(new Request(u, init), env);
const P = '/.well-known/assetlinks.json';

const r = await go('https://app.vault-it.co' + P);
ok(r.status === 200, 'app host: 200 (' + r.status + ')');
ok(!r.headers.get('Location'), 'app host: no redirect');
ok(/^application\/json; charset=utf-8$/i.test(r.headers.get('Content-Type') || ''), 'app host: Content-Type application/json; charset=utf-8 (' + r.headers.get('Content-Type') + ')');
const cc = r.headers.get('Cache-Control') || '';
const age = /max-age=(\d+)/.exec(cc);
ok(/public/.test(cc) && age && +age[1] > 0 && +age[1] <= 3600, 'app host: short public Cache-Control, an hour or less (' + cc + ')');
ok(r.headers.get('X-Frame-Options') === 'DENY' && !!r.headers.get('Content-Security-Policy'), 'app host: security headers kept');
let j = null; try { j = JSON.parse(await r.text()); } catch (e) {}
ok(Array.isArray(j) && j.length === 1, 'body is a JSON array with one statement');
const s = (j && j[0]) || {};
ok(Array.isArray(s.relation) && s.relation.length === 1 && s.relation[0] === 'delegate_permission/common.handle_all_urls', 'relation is delegate_permission/common.handle_all_urls');
ok(s.target && s.target.namespace === 'android_app', 'target namespace is android_app');
ok(s.target && s.target.package_name === 'co.vaultit.app', 'package_name is exactly co.vaultit.app');
const fp = (s.target && s.target.sha256_cert_fingerprints) || null;
ok(Array.isArray(fp), 'sha256_cert_fingerprints is an array (empty until the first upload to Play)');
ok((fp || []).every((x) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(x)), 'every fingerprint is 32 upper-case hex pairs');
ok(!/REPLACE_WITH/.test(JSON.stringify(j)), 'no placeholder text is served');

const h = await go('https://app.vault-it.co' + P, { method: 'HEAD' });
ok(h.status === 200 && (await h.text()) === '', 'HEAD: 200 with no body');
const p = await go('https://app.vault-it.co' + P, { method: 'POST' });
ok(p.status === 405, 'POST is refused (405)');

for (const host of ['vault-it.co']) {
  const l = await go('https://' + host + P);
  ok(l.status === 404, host + ': 404, not served on the landing host (' + l.status + ')');
}
const w = await go('https://www.vault-it.co' + P);
ok(w.status === 301 && w.headers.get('Location') === 'https://vault-it.co' + P, 'www still redirects to the bare domain, which then 404s');
const a = await go('https://app.vault-it.co/.well-known/assetlinks.json?x=1');
ok(a.status === 200, 'a query string does not change the answer');
const o = await go('https://app.vault-it.co/.well-known/other.json');
ok(o.status !== 200 || (await o.text()) !== JSON.stringify(j), 'other .well-known paths do not return the asset links');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
