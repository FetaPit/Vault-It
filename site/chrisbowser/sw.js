// Chris Bowser's card as a home-screen app (owner, 27 Nov 2026). Served at /sw.js on cbcopy.ptlive.design so it can look after the whole card.
// It keeps the card, its pictures, the contact file and its fonts on the phone so the card opens with no signal. Nothing is sent anywhere.
const CACHE = 'chris-card-v1';
const SHELL = ['/', '/chrisbowser/logo-letters.png', '/chrisbowser/logo-underline.png', '/chrisbowser/quill.png', '/chrisbowser/chris-cutout.webp', '/chrisbowser/ptlive.png', '/chrisbowser/chris-bowser.vcf',
  '/chrisbowser/manifest.webmanifest', '/chrisbowser/icon-192.png', '/chrisbowser/icon-512.png', '/chrisbowser/icon-maskable-512.png'];
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com$/;

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('chris-card-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// the card page: the network first (so changes show), the kept copy when there is no signal
function fresh(req, key) {
  return caches.open(CACHE).then((c) => fetch(req).then((res) => { if (res.ok) c.put(key, res.clone()); return res; })
    .catch(() => c.match(key).then((hit) => hit || Response.error())));
}
// pictures, the contact file and fonts: the kept copy at once, refreshed in the background
function kept(req) {
  return caches.open(CACHE).then((c) => c.match(req).then((hit) => {
    const net = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit || Response.error());
    return hit || net;
  }));
}

self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname === '/') return e.respondWith(fresh(req, '/'));
    if (SHELL.includes(url.pathname)) return e.respondWith(kept(req));
    return;
  }
  if (FONTS.test(url.origin)) e.respondWith(kept(req));
});
