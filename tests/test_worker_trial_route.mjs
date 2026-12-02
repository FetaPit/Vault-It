// vault-it.co/trial is the printed QR's address (owner, 28 Nov 2026: a new QR for print and events, "straight to sign-up" with a small "30 days
// free, no card" banner). The QR holds vault-it.co/trial?c=<code>; the Worker sends it into the app as /?trial=<code> with a 302 (never
// cached, so the target can change), on a preview host to the same host. Only a plain code (letters, digits, - and _, 4 to 40) is passed on:
// anything else, or no code, goes to the app with no trial, so the person meets the normal sign-up and card wall. Stand-in codes only.
// Run: node tests/test_worker_trial_route.mjs
import worker, { route } from '../worker/index.mjs';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const env = { ASSETS: { fetch: async () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }) } };
const go = async (u) => worker.fetch(new Request(u), env);
const loc = (r) => r.headers.get('Location');

for (const p of ['/trial', '/trial/']) {
  const r = await go('https://vault-it.co' + p + '?c=TESTQR1');
  ok(r.status === 302 && loc(r) === 'https://app.vault-it.co/?trial=TESTQR1', 'vault-it.co' + p + '?c=TESTQR1 → 302 to app.vault-it.co/?trial=TESTQR1 (' + r.status + ' ' + loc(r) + ')');
  ok(!/max-age=[1-9]/.test(r.headers.get('Cache-Control') || '') && r.headers.get('X-Frame-Options') === 'DENY', 'vault-it.co' + p + ': not cached, security headers on');
}
const mixed = await go('https://vault-it.co/trial?c=Test_QR-2&utm_source=poster');
ok(mixed.status === 302 && loc(mixed) === 'https://app.vault-it.co/?trial=Test_QR-2', 'letters, digits, - and _ pass; other query parts are dropped (' + loc(mixed) + ')');
for (const [q, why] of [['', 'no code'], ['?c=', 'an empty code'], ['?c=ab', 'a code too short'], ['?c=' + 'A'.repeat(41), 'a code too long'], ['?c=%3Cscript%3E', 'markup'], ['?c=TEST%20QR', 'a space'], ['?c=TEST.QR', 'a dot'], ['?c=TESTQR1&c=OTHER1', 'two codes']]) {
  const r = await go('https://vault-it.co/trial' + q);
  ok(r.status === 302 && loc(r) === 'https://app.vault-it.co/', why + ': the app with no trial (' + r.status + ' ' + loc(r) + ')');
}
const www = await go('https://www.vault-it.co/trial?c=TESTQR1');
ok(www.status === 301 && loc(www) === 'https://vault-it.co/trial?c=TESTQR1', 'www → 301 to the bare domain first, code kept (' + loc(www) + ')');
const http = await go('http://vault-it.co/trial?c=TESTQR1');
ok(http.status === 301 && loc(http) === 'https://vault-it.co/trial?c=TESTQR1', 'plain http → https first, code kept');
const prev = await go('https://vault-it-abc.pete.workers.dev/landing/trial?c=TESTQR1');
ok(prev.status === 302 && loc(prev) === 'https://vault-it-abc.pete.workers.dev/?trial=TESTQR1', 'preview host: /landing/trial → the app on the same host (' + loc(prev) + ')');
const prev2 = await go('https://vault-it-abc.pete.workers.dev/trial?c=TESTQR1');
ok(prev2.status === 302 && loc(prev2) === 'https://vault-it-abc.pete.workers.dev/?trial=TESTQR1', 'preview host: /trial → the app on the same host');
const head = await worker.fetch(new Request('https://vault-it.co/trial?c=TESTQR1', { method: 'HEAD' }), env);
ok(head.status === 302, 'HEAD is answered the same way');
const post = await worker.fetch(new Request('https://vault-it.co/trial?c=TESTQR1', { method: 'POST' }), env);
ok(post.status === 405, 'POST is refused, as everywhere');
// strict paths: only the exact path redirects
ok(route('vault-it.co', '/trials').file === '/landing/trials.html' && route('vault-it.co', '/trial/x').file === '/landing/trial/x.html' && route('vault-it.co', '/Trial').file === '/landing/Trial.html', 'only the exact path redirects on vault-it.co');
ok(route('app.vault-it.co', '/trial').file === '/app/trial.html', 'app.vault-it.co/trial is not a QR route (the QR points at vault-it.co)');
ok(route('vault-it.co', '/').file === '/landing/index.html' && route('vault-it.co', '/sign-up').file === '/landing/sign-up.html' && route('vault-it.co', '/demo-a').site === 'demo' && route('vault-it.co', '/demo-a').demo === '/', 'the landing page, sign-up and the demo link are untouched');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
