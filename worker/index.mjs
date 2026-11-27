// One Worker, two sites: app.vault-it.co → dist/app, vault-it.co → dist/landing (www redirects to the bare domain; plain http redirects to https).
// workers.dev preview links (Cloudflare makes one per branch) and localhost serve the app, and the landing page under /landing/;
// any other host gets a 404. Static files come from the assets binding; this only chooses the folder, adds the security
// headers and refuses anything but GET/HEAD. Nothing here reads cookies, bodies or user data.

export const HOSTS = { app: 'app.vault-it.co', root: 'vault-it.co', www: 'www.vault-it.co', ptlive: 'ptlive.design' };

// Wildcard hosting for cards (owner, 27 Nov 2026): any <label>.ptlive.design reaches this Worker, but only a label listed here is served;
// every other label is a 404. Adding a label is the approval gate for a card going live: the owner's yes, then one line, then a deploy.
// label -> the card's folder name in the built site (site/<folder>/ is published as landing/<folder>/ and landing/<folder>.html).
export const CARDS = { cbcopy: 'chrisbowser' };
const CARD_SUFFIX = '.ptlive.design';
export function cardFolder(hostname) {
  const h = hostname.toLowerCase().replace(/\.$/, '');
  if (!h.endsWith(CARD_SUFFIX)) return null;
  const label = h.slice(0, -CARD_SUFFIX.length);
  return Object.prototype.hasOwnProperty.call(CARDS, label) ? CARDS[label] : null;
}

// Which kind of host is this? 'www' | 'root' | 'app' | 'card' (an approved <label>.ptlive.design, see CARDS) | 'preview' (Cloudflare's workers.dev links, localhost) | null (anything else).
export function hostKind(hostname) {
  const h = hostname.toLowerCase().replace(/\.$/, '');                // 'app.vault-it.co.' is the same host
  if (h === HOSTS.www) return 'www';
  if (h === HOSTS.root) return 'root';
  if (h === HOSTS.app) return 'app';
  if (cardFolder(h)) return 'card';
  if (h === HOSTS.ptlive) return 'ptlive';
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

  // <label>.ptlive.design (owner, 27 Nov 2026): a client's digital business card on its own address (first: cbcopy, Chris Bowser). Only the card page and
  // the files it loads from /<folder>/ are served; every other path on this host is a 404, so none of the rest of the site shows up here.
  if (kind === 'card') {
    const f = cardFolder(hostname);
    if (pathname === '/') return { file: '/landing/' + f + '.html', site: 'landing', prod: true };
    if (pathname === '/favicon.ico') return { file: '/landing/' + f + '/favicon.ico', site: 'landing', prod: true };   // the tab icon browsers ask for by default
    if (pathname === '/sw.js') return { file: '/landing/' + f + '-sw.js', site: 'landing', prod: true };   // the offline helper, at the root so it covers the whole card
    if (pathname.startsWith('/' + f + '/') && /^\/[A-Za-z0-9\-]+\/[A-Za-z0-9._~\-]+$/.test(pathname)) return { file: '/landing' + pathname, site: 'landing', prod: true };
    return { notFound: true };
  }

  // ptlive.design/digital-business-card (owner, 27 Nov 2026): the virtual business card enquiry form. A Cloudflare route sends only this one path
  // to the Worker; the rest of ptlive.design stays with the existing site, and here every other path is a 404.
  if (kind === 'ptlive') {
    if (pathname === '/digital-business-card' || pathname === '/digital-business-card/') return { file: '/landing/digital-business-card/index.html', site: 'landing', prod: true };
    return { notFound: true };
  }

  // vault-it.co/demo-a (owner, 8 Nov 2026): the live demo link. Sends the visitor into the app with the Alex Morgan sample loaded
  // (the app reads ?demo=alex). On a preview host the app is on the same host, so it goes there instead of production.
  if ((kind === 'root' || kind === 'preview') && /^\/(landing\/)?demo-a\/?$/.test(pathname)) return { demo: '/?demo=alex', site: kind === 'root' ? 'app' : 'preview' };
  // app.vault-it.co/demo-a (owner, 11 Nov 2026): the same link typed on the app host opens the demo too, instead of a 404.
  if (kind === 'app' && /^\/demo-a\/?$/.test(pathname)) return { demo: '/?demo=alex', site: 'app' };

  let site, rest = pathname;
  if (kind === 'root') site = 'landing';
  else if (kind === 'app') site = 'app';
  else if (pathname === '/landing' || pathname.startsWith('/landing/')) { site = 'landing'; rest = pathname.slice('/landing'.length) || '/'; }   // previews: landing under /landing/
  else if (/^\/pitch(-|\/)/i.test(pathname)) site = 'landing';   // previews: the pitch deck, its presenter and /pitch/ assets at the root, as on vault-it.co, so the presenter's popup and the deck's asset paths work
  else site = 'app';
  if (rest.endsWith('/')) rest += 'index.html';
  else if (!/\.[A-Za-z0-9]+$/.test(rest)) rest += '.html';       // /recover → /recover.html
  if (rest === '/version.json' && site !== 'app') return { notFound: true };
  return { file: '/' + site + rest, site, prod: kind !== 'preview' };
}

const SECURITY = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), usb=()',
  // Only the directives the app can live with: it uses inline scripts and styles, so script-src is deliberately not restricted.
  'Content-Security-Policy': "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
};

// Report-only for now (nothing is blocked): the outside hosts the app calls, as named in the privacy notice (tests/test_csp_report_only.mjs).
// Inline scripts and styles are allowed because the app is one file; 'self' covers both sites' own files, blob:/data: cover generated models and photos.
const SB = 'https://legpubblzgknxdtvsant.supabase.co';
const CONNECT = [SB, 'wss://legpubblzgknxdtvsant.supabase.co', 'https://api.coingecko.com', 'https://open.er-api.com', 'https://api.metals.live', 'https://metals-api.com', 
  'https://www.alphavantage.co', 'https://api.anthropic.com', 'https://api.openverse.org', 'https://corsproxy.io',
  'https://api.notion.com', 'https://api.convertkit.com', 'https://www.shibrpc.com', 'https://challenges.cloudflare.com'];
const REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' blob: https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://challenges.cloudflare.com",
  "connect-src 'self' blob: data: " + CONNECT.join(' '),
  "img-src 'self' data: blob: https://logo.clearbit.com https://www.google.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
].join('; ');
SECURITY['Content-Security-Policy-Report-Only'] = REPORT_ONLY;

function withHeaders(res, { file, prod } = {}) {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(SECURITY)) h.set(k, v);
  if (!prod) h.set('X-Robots-Tag', 'noindex');
  if (file && file.endsWith('.vcf') && res.status === 200) {   // contact cards (vault-it.co/pete): iPhone Safari opens text/vcard in its add-contact screen
    h.set('Content-Type', 'text/vcard; charset=utf-8');
    h.set('Content-Disposition', 'inline; filename="' + file.split('/').pop() + '"');
  }
  if (file && (file.endsWith('.html') || file.endsWith('/version.json') || file.endsWith('/sw.js') || file.endsWith('/pete-sw.js') || file.endsWith('-sw.js') || file.endsWith('.webmanifest'))) h.set('Cache-Control', file.endsWith('.json') ? 'no-store' : 'no-cache');   // the worker script and manifest must never be stale
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return withHeaders(new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } }), { prod: true });

    const kind = hostKind(url.hostname);
    if (url.protocol === 'http:' && (kind === 'www' || kind === 'root' || kind === 'app' || kind === 'card' || kind === 'ptlive')) {   // production is HTTPS only
      return withHeaders(Response.redirect('https://' + url.hostname.replace(/\.$/, '') + url.pathname + url.search, 301), { prod: true });
    }
    const r = route(url.hostname, url.pathname);
    if (r.redirect) return withHeaders(Response.redirect(r.redirect + url.pathname + url.search, 301), { prod: true });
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
