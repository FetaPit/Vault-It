// Bio links for the social channels (owner, 6 Dec 2026: "Build the lead funnel for links from insta tik tok and linkedin").
// vault-it.co/ig, /tt and /li send the visitor to the sign-up page with utm_source (instagram | tiktok | linkedin), utm_medium=bio and
// utm_campaign=bio (302, never cached, so the target can change). A post link may pass utm_content, which is kept when it is plain
// (letters, digits, space, _ . - + |, up to 100); every other query part is dropped. On a preview host the landing page is under /landing/.
// The scheme is docs/marketing/UTM.md (marketing branches). Run: node tests/test_worker_social_routes.mjs
import worker, { route } from '../worker/index.mjs';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const env = { ASSETS: { fetch: async () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } }) } };
const go = async (u, method) => worker.fetch(new Request(u, { method: method || 'GET' }), env);
const loc = (r) => r.headers.get('Location');
const CH = { ig: 'instagram', tt: 'tiktok', li: 'linkedin' };

for (const [p, src] of Object.entries(CH)) {
  for (const path of ['/' + p, '/' + p + '/']) {
    const r = await go('https://vault-it.co' + path);
    ok(r.status === 302 && loc(r) === 'https://vault-it.co/sign-up?utm_source=' + src + '&utm_medium=bio&utm_campaign=bio', 'vault-it.co' + path + ' → 302 to /sign-up with ' + src + ', bio, bio (' + r.status + ' ' + loc(r) + ')');
    ok(!/max-age=[1-9]/.test(r.headers.get('Cache-Control') || '') && r.headers.get('X-Frame-Options') === 'DENY', 'vault-it.co' + path + ': not cached, security headers on');
  }
  const c = await go('https://vault-it.co/' + p + '?utm_content=reel-12');
  ok(loc(c) === 'https://vault-it.co/sign-up?utm_source=' + src + '&utm_medium=bio&utm_campaign=bio&utm_content=reel-12', '/' + p + ': a post link\'s utm_content is kept (' + loc(c) + ')');
  const x = await go('https://vault-it.co/' + p + '?utm_source=evil&utm_medium=paid&utm_campaign=2026-w49-house-builds&fbclid=abc&utm_content=carousel_3');
  ok(loc(x) === 'https://vault-it.co/sign-up?utm_source=' + src + '&utm_medium=bio&utm_campaign=2026-w49-house-builds&utm_content=carousel_3', '/' + p + ': source and medium are fixed by the route; a post link\'s campaign and content pass through; click ids are dropped (' + loc(x) + ')');
  for (const [q, why] of [['?utm_campaign=a%26b', 'an encoded & in utm_campaign'], ['?utm_campaign=' + 'a'.repeat(101), 'a utm_campaign over 100'], ['?utm_campaign=a&utm_campaign=b', 'two utm_campaign values'], ['?utm_content=', 'an empty utm_content'], ['?utm_content=%3Cscript%3E', 'markup'], ['?utm_content=' + 'a'.repeat(101), 'a utm_content over 100'], ['?utm_content=a%26utm_source%3Dx', 'an encoded &'], ['?utm_content=a&utm_content=b', 'two utm_content values']]) {
    const r = await go('https://vault-it.co/' + p + q);
    ok(r.status === 302 && loc(r) === 'https://vault-it.co/sign-up?utm_source=' + src + '&utm_medium=bio&utm_campaign=bio', why + ': dropped, the link still works (' + loc(r) + ')');
  }
  const www = await go('https://www.vault-it.co/' + p + '?utm_content=reel-12');
  ok(www.status === 301 && loc(www) === 'https://vault-it.co/' + p + '?utm_content=reel-12', 'www → 301 to the bare domain first, utm_content kept');
  const http = await go('http://vault-it.co/' + p + '?utm_content=reel-12');
  ok(http.status === 301 && loc(http) === 'https://vault-it.co/' + p + '?utm_content=reel-12', 'plain http → https first');
  const prev = await go('https://vault-it-abc.pete.workers.dev/landing/' + p + '?utm_content=reel-12');
  ok(prev.status === 302 && loc(prev) === 'https://vault-it-abc.pete.workers.dev/landing/sign-up?utm_source=' + src + '&utm_medium=bio&utm_campaign=bio&utm_content=reel-12', 'preview host: /landing/' + p + ' → the landing sign-up on the same host (' + loc(prev) + ')');
  const head = await go('https://vault-it.co/' + p, 'HEAD');
  ok(head.status === 302, '/' + p + ': HEAD is answered the same way');
  const post = await go('https://vault-it.co/' + p, 'POST');
  ok(post.status === 405, '/' + p + ': POST is refused, as everywhere');
  ok(route('app.vault-it.co', '/' + p).file === '/app/' + p + '.html', 'app.vault-it.co/' + p + ' is not a bio link (they point at vault-it.co)');
  ok(route('vault-it.co', '/' + p.toUpperCase()).file === '/landing/' + p.toUpperCase() + '.html', 'only the exact lower-case path redirects');
  ok(route('vault-it.co', '/' + p + 'x').file === '/landing/' + p + 'x.html' && route('vault-it.co', '/' + p + '/x').file === '/landing/' + p + '/x.html', 'only the exact path redirects');
}
ok(route('vault-it.co', '/').file === '/landing/index.html' && route('vault-it.co', '/sign-up').file === '/landing/sign-up.html' && route('vault-it.co', '/trial').trial === true && route('vault-it.co', '/demo-a').demo === '/?demo=alex', 'the landing page, sign-up, /trial and /demo-a are unchanged');
console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
