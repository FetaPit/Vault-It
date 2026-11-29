// 3D model library packs (29 Nov 2026): the picker has a chip for every set in the bigger library (Home, Vehicles, Technology,
// Liabilities beside Top 100, Cars, Instruments, Collectibles); a chip filters to its set; a tile names its set by the chip label;
// nine chips never make the picker scroll sideways on a phone. Run: node tests/test_model_library_sets.js
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const http = require('http'), fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const mk = (id, set, item, title) => ({ id, uid: set + ':' + id, set, item, title, rank: 1, group: set, kind: 'x', tags: [], tris: 900, standin: false, provider: 'polyhaven', licence: 'CC0 1.0', creator: 'A Maker',
  source: 'https://polyhaven.com/a/' + id, attribution: '"' + title + '" by A Maker', file: 'glb/' + id + '.glb', thumb: 'thumb/' + id + '.webp', bytes: 100 });
const SETS = [['top100', 'Top 100'], ['assets', 'Home'], ['cars', 'Cars'], ['vehicles', 'Vehicles'], ['technology', 'Technology'], ['instruments', 'Instruments'], ['collectibles', 'Collectibles'], ['liabilities', 'Liabilities']];
const CAT = { count: SETS.length, models: SETS.map((s, i) => mk('M' + i, s[0], 'Thing ' + i, 'Model ' + i)) };
const seed = () => {
  localStorage.setItem('vi-theme', 'dark'); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('vi_pioneer', JSON.stringify({ active: true, email: 't@t.com' }));
  localStorage.setItem('pos_al1', JSON.stringify({ cashAccounts: [], otherAssets: [{ id: 11, name: 'Test item', value: 100 }], liabilities: [] }));
};
const ROOT = path.join(__dirname, '..'), INDEX = process.env.VI_INDEX || path.join(ROOT, 'index.html');
const srv = http.createServer((q, r) => { const f = q.url.split('?')[0] === '/index.html' ? INDEX : path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': /\.html$/.test(f) ? 'text/html; charset=utf-8' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
async function boot(b, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' }); await routeThree(ctx);
  await ctx.exposeFunction('__models', url => /catalog\.json$/.test(url) ? { type: 'application/json', b64: Buffer.from(JSON.stringify(CAT)).toString('base64') } : /thumb\//.test(url) ? { type: 'image/png', b64: PNG.toString('base64') } : null);
  await ctx.addInitScript(() => { const of = window.fetch; window.fetch = function (u) { const url = String(u && u.url || u); if (!/(^|\/)models\//.test(url)) return of.apply(this, arguments);
    return window.__models(url).then(r => { if (!r) return new Response('', { status: 404 }); const bin = atob(r.b64), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Response(a, { status: 200, headers: { 'content-type': r.type } }); }); }; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(seed); await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html');
  await p.waitForFunction(() => typeof showTab === 'function' && typeof i3dPick === 'function' && window.alState && typeof renderAlTab === 'function', null, { timeout: 15000 });
  await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
  await p.evaluate(() => { showTab('assets'); renderAlTab(); }); await p.waitForTimeout(300);
  await p.evaluate(() => i3dPick('wi', 11)); await p.waitForSelector('#i3d-modal .i3d-li', { timeout: 8000 }).catch(() => {});
  return { ctx, p, errs };
}
(async () => {
  await new Promise(res => srv.listen(0, '127.0.0.1', res));
  const b = await chromium.launch();
  const { ctx, p, errs } = await boot(b, 1100);
  const chips = await p.evaluate(() => [...document.querySelectorAll('#i3d-modal .i3d-chip')].map(c => [c.dataset.set, c.textContent.trim()]));
  ok(JSON.stringify(chips) === JSON.stringify([['all', 'All']].concat(SETS)), 'the picker has a chip for every set, in order (' + chips.map(c => c[1]).join(', ') + ')');
  for (const [set, label] of SETS) {
    const hit = await p.evaluate(s => { const c = document.querySelector('#i3d-modal .i3d-chip[data-set="' + s + '"]'); if (!c) return null; c.click();
      return { cids: [...document.querySelectorAll('#i3d-modal .i3d-li')].map(x => x.dataset.cid), text: (document.querySelector('#i3d-modal .i3d-li') || {}).textContent || '', pressed: c.getAttribute('aria-pressed') }; }, set);
    ok(hit && hit.cids.length === 1 && hit.cids[0].indexOf(set + ':') === 0 && hit.pressed === 'true', label + ': the chip lists only its own set ' + JSON.stringify(hit && hit.cids));
    ok(hit && hit.text.indexOf(label) > -1, label + ': a tile names its set by the chip label');
  }
  await p.click('#i3d-modal .i3d-chip[data-set="all"]');
  ok(await p.evaluate(() => document.querySelectorAll('#i3d-modal .i3d-li').length) === SETS.length, 'All lists every set again');
  ok(errs.length === 0, 'no page errors ' + errs.join('|'));
  await ctx.close();
  for (const w of [320, 390]) {
    const x = await boot(b, w);
    const r = await x.p.evaluate(() => { let small = 0; document.querySelectorAll('#i3d-modal .i3d-chip').forEach(e => { if (parseFloat(getComputedStyle(e).fontSize) < 10.5) small++; });
      const c = document.querySelector('#i3d-modal .inv-card'), s = document.querySelector('#i3d-modal .i3d-sets'); return { side: document.documentElement.scrollWidth - innerWidth, card: c.scrollWidth - c.clientWidth, row: s.scrollWidth - s.clientWidth, small, n: s.children.length }; });
    ok(r.n === SETS.length + 1 && r.side <= 0 && r.card <= 0 && r.row <= 0, w + ' px: nine chips wrap, no sideways scroll ' + JSON.stringify(r));
    ok(r.small === 0, w + ' px: no chip text under 10.5 px');
    await x.ctx.close();
  }
  await b.close(); srv.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
