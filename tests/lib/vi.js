'use strict';
// Shared test setup: where the app under test is, and how browser tests reach it.
//
//   VI_INDEX=/path/to/index.html   the index.html under test (default: this repo's). Its folder is the repo root.
//   VI_FILE=1                      open file:// URLs as they are (no local web server), for comparing with the old way
//
// Browser tests name the app as a file URL (FILE_URL below). When a test launches Playwright's Chromium, this module
// serves the root folder over http://127.0.0.1 (one small static server per test process, a free port, closed when the
// process ends) and turns every file:// URL inside the root into the matching http:// one at page.goto. Headless Chrome
// on file:// sometimes empties or loses localStorage, and the live site is http(s), so http is the truer test.
// Nothing here needs /home/user, /tmp or a particular drive: it works from __dirname, os.tmpdir() and the environment.
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { pathToFileURL, fileURLToPath } = require('url');

const REPO = path.resolve(__dirname, '..', '..');
const INDEX = path.resolve(process.env.VI_INDEX || path.join(REPO, 'index.html'));
const ROOT = path.dirname(INDEX);
const FILE_URL = pathToFileURL(INDEX).href;
const TMP = os.tmpdir();
const LOG_DIR = process.env.LOG_DIR || path.join(TMP, 'vaultit-test-logs');
const LEGACY = '/home/user/Vault-It';   // the old fixed checkout path; URLs still spelled that way are mapped onto ROOT

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.woff': 'font/woff', '.woff2': 'font/woff2', '.webm': 'video/webm', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm' };

// The card wall (owner, 12 Nov 2026): the app opens only when the server says the account is on a plan. Tests have no server,
// so on a loopback or file address (never a deployed one) the app lets a test stand in for that answer: window.__viPlanStub
// ('on' | 'off' | 'unreachable', see src/app/paywall/plan-wall.js). Every browser context a test opens gets 'on', so the rest of
// the suite meets the app as an account on a plan does. A test of the wall itself calls planStub(null) before it opens a
// context and answers the profile read with its own stand-in Supabase.
let PLAN_STUB = 'on';
function planStub(v) { PLAN_STUB = v || null; }
// supabase-js is the app's own file since v0.96 (vendor/supabase-js-*.js; before that it came from jsDelivr, which this sandbox's browser
// never reaches). The suite was built on that: a test either stands in for supabase-js itself (window.supabase) or runs with none. So the
// real library stays out of every page served from this repo unless a test asks for it (realSupabase(true), as tests/test_plan_check_speed.js
// does). A test that serves a built site itself (test_sw.js) is not touched.
let REAL_SUPA = false;
function realSupabase(v) { REAL_SUPA = !!v; }
const blockSupa = ctx => (REAL_SUPA || !ctx || ctx.__viNoSupa) ? Promise.resolve(ctx) : (ctx.__viNoSupa = true, ctx.route(u => u.protocol === 'file:' ? /\/vendor\/supabase-js-[^/]*\.js$/.test(u.pathname) : !!ORIGIN && u.origin === ORIGIN && /^\/vendor\/supabase-js-[^/]*\.js$/.test(u.pathname), r => r.abort()).then(() => ctx, () => ctx));

let serverP = null, ORIGIN = null;
function serve() {   // resolves to 'http://127.0.0.1:PORT'
  if (serverP) return serverP;
  serverP = new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      let rel; try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); return res.end(); }
      if (rel.endsWith('/')) rel += 'index.html';
      // The page's own request for supabase-js is aborted by blockSupa, but the app's offline worker (sw.js) also fetches it, into its
      // cache on install, and on the next load hands the page the real library from there, replacing the test's stand-in. Whether
      // Playwright routes a service worker's own requests depends on its version (1.56, as CI runs, does not; 1.63 does), so a stand-in
      // test passed here and failed in CI after a reload (test_sign_out_session part 6). The server refuses the file itself, so no
      // version can cache it. realSupabase(true) still gets it.
      if (!REAL_SUPA && /^\/vendor\/supabase-js-[^/]*\.js$/.test(rel)) { res.writeHead(404); return res.end('blocked in tests'); }
      const file = path.resolve(ROOT, '.' + rel);
      if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
      fs.stat(file, (e, st) => {
        if (e || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
        res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-store' });
        fs.createReadStream(file).pipe(res);
      });
    });
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => { srv.unref(); ORIGIN = 'http://127.0.0.1:' + srv.address().port; resolve(ORIGIN); });
  });
  return serverP;
}

// file:// URL -> path inside ROOT (relative, with its ?query and #hash), or null when it is not ours
function relInRoot(u) {
  let p, tail = '';
  const m = /^(file:\/\/[^?#]*)([?#].*)?$/.exec(u); if (!m) return null; tail = m[2] || '';
  try { p = fileURLToPath(m[1]); } catch (e) { return null; }
  const norm = x => path.resolve(x);
  const n = norm(p);
  const legacy = norm(LEGACY);
  if (n === legacy || n.startsWith(legacy + path.sep)) { const r = path.relative(legacy, n).split(path.sep).join('/'); return (r === 'index.html' ? path.basename(INDEX) : r) + tail; }
  if (n === ROOT || n.startsWith(ROOT + path.sep)) return path.relative(ROOT, n).split(path.sep).join('/') + tail;
  if (n === INDEX) return path.basename(INDEX) + tail;
  return null;
}
async function toHttp(u) {
  if (typeof u !== 'string' || process.env.VI_FILE || !/^file:/i.test(u)) return u;
  const r = relInRoot(u); if (r === null) return u;
  return (await serve()) + '/' + r.split('/').map((s, i, a) => i === a.length - 1 ? s : encodeURIComponent(s)).join('/');
}

// Patch Playwright once so goto() understands file URLs inside ROOT. Quietly does nothing for tests that do not use Playwright.
let patched = false;
function patchPlaywright() {
  if (patched || process.env.VI_FILE) return; let pw; try { pw = require('playwright'); } catch (e) { return; }
  patched = true;
  const wrapGoto = proto => { if (!proto || proto.__viGoto) return; const orig = proto.goto; proto.goto = async function (u, o) { return orig.call(this, await toHttp(u), o); }; proto.__viGoto = true; };
  // "Offline" tests abort every http(s) request. The app now arrives over http from our own server, so an abort aimed at
  // that server (and only that one) is passed on instead; every other host stays blocked. One exception: supabase-js is our own
  // copy since v0.96 (vendor/supabase-js-*.js, before that on jsDelivr), and a test that blocks /supabase-js/ still means to block it.
  const wrapRoute = proto => { if (!proto || proto.__viRoute || !proto.route) return; const orig = proto.route; proto.__viRoute = true;
    proto.route = function (url, handler, opts) { if (typeof handler !== 'function') return orig.call(this, url, handler, opts);
      const h = function (route, request) { let u = ''; try { u = (request || route.request()).url(); } catch (e) {}
        if (ORIGIN && u.startsWith(ORIGIN + '/') && !u.startsWith(ORIGIN + '/vendor/supabase-js-')) route = new Proxy(route, { get(t, k) { return k === 'abort' ? () => t.fallback() : (typeof t[k] === 'function' ? t[k].bind(t) : t[k]); } });
        return handler.call(this, route, request); };
      return orig.call(this, url, h, opts); }; };
  const seePage = page => { if (!page) return page; wrapGoto(Object.getPrototypeOf(page)); wrapRoute(Object.getPrototypeOf(page)); try { wrapGoto(Object.getPrototypeOf(page.mainFrame())); } catch (e) {} return page; };
  const wrapMaker = (proto, name, after) => { if (!proto || !proto[name] || proto[name].__vi) return; const orig = proto[name]; const w = async function () { return after(await orig.apply(this, arguments)); }; w.__vi = true; proto[name] = w; };
  const seeContext = async ctx => { if (!ctx) return ctx; const cp = Object.getPrototypeOf(ctx); wrapRoute(cp); wrapMaker(cp, 'newPage', seePage); ctx.pages().forEach(seePage); ctx.on('page', seePage);
    await blockSupa(ctx);
    if (PLAN_STUB && !ctx.__viPlanStub) { ctx.__viPlanStub = true; return ctx.addInitScript('if (typeof window.__viPlanStub === "undefined") window.__viPlanStub = ' + JSON.stringify(PLAN_STUB) + ';').then(() => ctx, () => ctx); }
    return ctx; };
  const seeBrowser = b => { if (!b) return b; const bp = Object.getPrototypeOf(b); wrapMaker(bp, 'newContext', seeContext); wrapMaker(bp, 'newPage', async page => { await blockSupa(page && page.context()); return seePage(page); }); b.contexts().forEach(seeContext); return b; };
  for (const bt of [pw.chromium, pw.firefox, pw.webkit]) {
    if (!bt) continue; const bp = Object.getPrototypeOf(bt);
    wrapMaker(bp, 'launch', seeBrowser); wrapMaker(bp, 'connect', seeBrowser); wrapMaker(bp, 'connectOverCDP', seeBrowser); wrapMaker(bp, 'launchPersistentContext', seeContext);
  }
}
patchPlaywright();

module.exports = { REPO, ROOT, INDEX, FILE_URL, TMP, LOG_DIR, serve, toHttp, planStub, realSupabase, fileUrl: rel => pathToFileURL(path.join(ROOT, rel)).href };
