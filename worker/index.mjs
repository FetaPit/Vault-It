// One Worker, two sites: app.vault-it.co → dist/app, vault-it.co → dist/landing (www redirects to the bare domain; plain http redirects to https).
// workers.dev preview links (Cloudflare makes one per branch) and localhost serve the app, and the landing page under /landing/;
// any other host gets a 404. Static files come from the assets binding; this only chooses the folder, adds the security
// headers and refuses anything but GET/HEAD. Nothing here reads cookies, bodies or user data.

export const HOSTS = { app: 'app.vault-it.co', root: 'vault-it.co', www: 'www.vault-it.co' };

// Which kind of host is this? 'www' | 'root' | 'app' | 'preview' (Cloudflare's workers.dev links, localhost) | null (anything else).
export function hostKind(hostname) {
  const h = hostname.toLowerCase().replace(/\.$/, '');                // 'app.vault-it.co.' is the same host
  if (h === HOSTS.www) return 'www';
  if (h === HOSTS.root) return 'root';
  if (h === HOSTS.app) return 'app';
  if (h.endsWith('.workers.dev') || h === 'localhost' || h === '127.0.0.1') return 'preview';
  return null;
}

// Where a request should be served from. Returns { redirect } or { file } (a path inside the assets folder) or { notFound }.
// The path is judged exactly as the URL parser delivered it, never decoded and re-parsed: every published file has a plain name,
// so anything with '%', backslashes, control characters, dot segments or empty segments is simply not a file we serve.
export function route(hostname, pathname) {
  const kind = hostKind(hostname);
  if (!kind) return { notFound: true };
  if (kind === 'www') return { redirect: 'https://' + HOSTS.root };
  if (!/^\/[A-Za-z0-9._~\-\/]*$/.test(pathname) || pathname.includes('//') || pathname.split('/').some((s) => s === '.' || s === '..')) return { notFound: true };

  // vault-it.co/demo-a (owner, 8 Nov 2026): the live demo link. Sends the visitor into the app with the Alex Morgan sample loaded
  // (the app reads ?demo=alex). On a preview host the app is on the same host, so it goes there instead of production.
  if ((kind === 'root' || kind === 'preview') && /^\/(landing\/)?demo-a\/?$/.test(pathname)) return { demo: '/?demo=alex', site: kind === 'root' ? 'app' : 'preview' };
  // app.vault-it.co/demo-a (owner, 11 Nov 2026): the same link typed on the app host opens the demo too, instead of a 404.
  if (kind === 'app' && /^\/demo-a\/?$/.test(pathname)) return { demo: '/?demo=alex', site: 'app' };
  // vault-it.co/trial (owner, 28 Nov 2026): the printed QR, vault-it.co/trial?c=<code>. Sends the visitor straight to sign-up in the app with the
  // code as ?trial=<code> (trialTarget); the app remembers it and the server decides (migration 017). On a preview host, the app on the same host.
  if ((kind === 'root' || kind === 'preview') && /^\/(landing\/)?trial\/?$/.test(pathname)) return { trial: true, site: kind === 'root' ? 'app' : 'preview' };

  let site, rest = pathname;
  if (kind === 'root') site = 'landing';
  else if (kind === 'app') site = 'app';
  else if (pathname === '/landing' || pathname.startsWith('/landing/')) { site = 'landing'; rest = pathname.slice('/landing'.length) || '/'; }   // previews: landing under /landing/
  else if (/^\/(pitch(-|\/)|fonts\/|n2qqwgenk52t$)/i.test(pathname)) site = 'landing';   // previews: the pitch deck, its presenter and /pitch/ assets at the root, as on vault-it.co, so the presenter's popup and the deck's asset paths work
  else site = 'app';
  if (rest.endsWith('/')) rest += 'index.html';
  else if (!/\.[A-Za-z0-9]+$/.test(rest)) rest += '.html';       // /recover → /recover.html
  if (rest === '/version.json' && site !== 'app') return { notFound: true };
  return { file: '/' + site + rest, site, prod: kind !== 'preview' };
}

// The app address for a QR visit: only one plain code is passed on (letters, digits, - and _, 4 to 40, as migration 017's check); anything
// else, or no code, opens the app with no trial (the normal sign-up and card wall). Other query parts are dropped.
export function trialTarget(search) {
  const all = new URLSearchParams(search || '').getAll('c');
  return all.length === 1 && /^[A-Za-z0-9_-]{4,40}$/.test(all[0]) ? '/?trial=' + all[0] : '/';
}

const SECURITY = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), usb=()',
};

// Enforced since 29 Nov 2026 (owner: "go build the security fixes here"; tests/test_security_quick_wins.mjs, tests/test_csp_browser.js):
// the browser refuses any script, connection, image, font, style or frame not listed here. Only the outside hosts the app
// calls, as named in the privacy notice. Inline scripts and styles stay allowed because the app is one file; 'self' covers
// both sites' own files, blob:/data: cover generated models and photos. Clearbit, corsproxy.io, Notion and cdnjs are gone.
const SB = 'https://legpubblzgknxdtvsant.supabase.co';
const CONNECT = [SB, 'wss://legpubblzgknxdtvsant.supabase.co', 'https://api.coingecko.com', 'https://open.er-api.com', 'https://api.metals.live', 'https://metals-api.com',
  'https://www.alphavantage.co', 'https://api.anthropic.com', 'https://api.openverse.org', 'https://api.convertkit.com', 'https://www.shibrpc.com', 'https://challenges.cloudflare.com', 'https://play.google.com'];
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' blob: https://cdn.jsdelivr.net https://challenges.cloudflare.com",
  "connect-src 'self' blob: data: " + CONNECT.join(' '),
  // images: coin logos (jsDelivr), bank and ticker logos (www.google.com/s2/favicons, which redirects to tN.gstatic.com, and the
  // policy is checked on every hop), Openverse photo-search thumbnails (also saved on items, so they must keep showing)
  "img-src 'self' data: blob: https://cdn.jsdelivr.net https://www.google.com https://*.gstatic.com https://api.openverse.org",
  "font-src 'self' data: https://fonts.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');
SECURITY['Content-Security-Policy'] = CSP;

// /.well-known/security.txt (RFC 9116) on every host, served from here rather than as a file so it never depends on the
// assets upload keeping a dot-folder. Renew the Expires date before it passes (tests/test_security_quick_wins.mjs checks it).
// Not exported: workerd treats every named export as an entry point and refuses to start on a string (tests/test_worker_starts.mjs).
const SECURITY_TXT = [
  'Contact: mailto:hello@vault-it.co',
  'Expires: 2027-11-28T23:59:59.000Z',
  'Preferred-Languages: en',
  'Canonical: https://vault-it.co/.well-known/security.txt',
  '',
].join('\n');

// /.well-known/assetlinks.json (Digital Asset Links) on app.vault-it.co only: ties the Play wrapper (co.vaultit.app) to this origin so
// the installed app opens without a browser address bar. The fingerprints are PUBLIC certificate fingerprints from the Play Console
// (App integrity, Play app signing page). Served from here for the same reason as security.txt. Not exported (workerd entry points).
const ASSETLINKS = JSON.stringify([{
  relation: ['delegate_permission/common.handle_all_urls'],
  target: {
    namespace: 'android_app',
    package_name: 'co.vaultit.app',
    sha256_cert_fingerprints: [
      // the certificate that signs the build Play serves to phones (read from the signed universal APK, 26 Dec 2026)
      'D7:A9:6C:17:4C:C7:FA:F3:D6:EF:C6:B7:A3:DE:31:B5:13:F1:D2:C1:6D:08:40:3C:6B:37:B6:0F:37:61:7F:E1',
      'F8:7B:54:BC:75:06:F4:96:82:6A:19:5C:F0:07:80:97:41:26:CB:E1:77:B9:7B:CC:79:95:C2:7F:8A:31:BC:EC',
      // second certificate on the same Play app signing page (25 Dec 2026): it was unclear which one signs the Play build, so both public fingerprints are listed
      'CC:0E:C0:27:7D:BC:7E:36:C9:2B:9A:78:11:69:CA:A6:8C:E9:DC:1A:6C:D8:04:C2:ED:EE:B8:64:2A:37:90:00',
    ],
  },
}], null, 2) + '\n';

function withHeaders(res, { file, prod } = {}) {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(SECURITY)) h.set(k, v);
  if (!prod) h.set('X-Robots-Tag', 'noindex');
  if (file === '/landing/n2qqwgenk52t.html') h.set('X-Robots-Tag', 'noindex, nofollow');   // the private deck is never indexed
  if (file && file.endsWith('.vcf') && res.status === 200) {   // contact cards (vault-it.co/pete): iPhone Safari opens text/vcard in its add-contact screen
    h.set('Content-Type', 'text/vcard; charset=utf-8');
    h.set('Content-Disposition', 'inline; filename="' + file.split('/').pop() + '"');
  }
  if (file && /^\/app\/vendor\/[\w.-]+-\d+\.\d+\.\d+\.js$/.test(file) && res.status === 200) h.set('Cache-Control', 'public, max-age=31536000, immutable');   // a versioned library file (v0.96): its name changes with every new version
  if (file && (file.endsWith('.html') || file.endsWith('/version.json') || file.endsWith('/sw.js') || file.endsWith('/pete-sw.js') || file.endsWith('.webmanifest'))) h.set('Cache-Control', file.endsWith('.json') ? 'no-store' : 'no-cache');   // the worker script and manifest must never be stale
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return withHeaders(new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } }), { prod: true });

    const kind = hostKind(url.hostname);
    if (url.protocol === 'http:' && (kind === 'www' || kind === 'root' || kind === 'app')) {   // production is HTTPS only
      return withHeaders(Response.redirect('https://' + url.hostname.replace(/\.$/, '') + url.pathname + url.search, 301), { prod: true });
    }
    if (kind === 'app' && url.pathname === '/.well-known/assetlinks.json') return withHeaders(new Response(request.method === 'HEAD' ? null : ASSETLINKS, { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } }), { prod: true });
    if (kind && url.pathname === '/.well-known/security.txt') return withHeaders(new Response(request.method === 'HEAD' ? null : SECURITY_TXT, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' } }), { prod: kind !== 'preview' });
    const r = route(url.hostname, url.pathname);
    if (r.redirect) return withHeaders(Response.redirect(r.redirect + url.pathname + url.search, 301), { prod: true });
    if (r.trial) return withHeaders(Response.redirect((r.site === 'app' ? 'https://' + HOSTS.app : url.origin) + trialTarget(url.search), 302), { prod: true });   // 302, as the demo link
    if (r.demo) return withHeaders(Response.redirect((r.site === 'app' ? 'https://' + HOSTS.app : url.origin) + r.demo, 302), { prod: true });   // 302: never cached by the browser, so the target can change
    if (r.notFound) return withHeaders(new Response('Not found', { status: 404 }), { prod: true });

    const target = new URL(r.file, url.origin);
    if (!target.pathname.startsWith('/' + r.site + '/')) return withHeaders(new Response('Not found', { status: 404 }), { prod: true });   // invariant: never leave the site's own folder

    const asset = await env.ASSETS.fetch(new Request(target, { method: request.method, headers: request.headers }));
    if (asset.status === 404 || asset.status >= 500) {
      const nf = await env.ASSETS.fetch(new Request(new URL('/' + r.site + '/404.html', url.origin)));
      return withHeaders(new Response(nf.body, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } }), { prod: r.prod });
    }
    return withHeaders(asset, r);
  },
};
