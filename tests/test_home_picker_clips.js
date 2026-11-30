// Welcome "Which home are you saving for?": rectangular viewports with recorded clips (owner, 30 Nov 2026: "Needs to show the buildings
// in a lighter, contrasting a lot more against the background. And also, instead of circle containers, add them in their own rectangular
// viewport and just show them rotating ever so slightly, and put the ground plane in there. Don't actually have a 3D model, just have a
// recording of it rotating. Doesn't need to be interactable.").
//   1. files: for each of the six homes, Night and Daylight, a WebM, an MP4 and a still exist (img/homes), each clip under 150 KB, 4:3;
//      tools/build_site.js publishes them; the service worker leaves the video to the browser (range requests) and the render script is there
//   2. 390 Night: six 4:3 rectangles (not circles), labels unchanged, no canvas and no WebGL in the grid, each tile holds its still and a
//      muted, looping, autoplaying, inline video with no controls, WebM first then MP4, Night files; the clips play; nothing is fetched
//      while the sign-in card is on top
//   3. the houses are light on a dark plate (Night still: the brightest part of the house far above the background)
//   4. tap picks (aria-pressed on that one only), keyboard Enter and Space pick, a sideways drag does not turn anything; saved house type
//      unchanged until Start
//   5. Daylight: the Daylight files; switching theme swaps them; closing the welcome frees the videos
//   6. reduced motion: the still only, no video
//   7. no sideways scroll at 320, 390 and 1100 px; no page errors
// Run: node tests/test_home_picker_clips.js
require('./lib/vi');
const { chromium } = require('playwright'); const routeThree = require('./three_route');
const fs = require('fs'), path = require('path');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
const ROOT = require('./lib/vi').ROOT;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const HIDE = '#sync-banner,#trial-banner,#pro-offer-modal,#tester-welcome{display:none!important}';
const TYPES = ['terraced', 'semi', 'detached', 'mansion', 'flat', 'apartment'];
const NAMES = ['Terraced', 'Semi-detached', 'Detached', 'Manor house', 'Small flat', 'Apartment'];

// ── 1. files ──
const dir = path.join(ROOT, 'img', 'homes');
let missing = [], big = [], sizes = [];
for (const t of TYPES) for (const th of ['night', 'day']) for (const x of ['webm', 'mp4', 'webp']) {
  const f = path.join(dir, t + '-' + th + '.' + x);
  if (!fs.existsSync(f)) { missing.push(t + '-' + th + '.' + x); continue; }
  const kb = fs.statSync(f).size / 1024; if (x !== 'webp') sizes.push(Math.round(kb)); if (kb >= 150) big.push(t + '-' + th + '.' + x + ' ' + kb.toFixed(0) + ' KB');
}
ok(!missing.length, '1 every home has a WebM, an MP4 and a still for Night and Daylight' + (missing.length ? ' (missing ' + missing.join(', ') + ')' : ''));
ok(!big.length && sizes.length === 24, '1 each clip is under 150 KB (largest ' + Math.max(0, ...sizes) + ' KB)' + (big.length ? ': ' + big.join(', ') : ''));
const bs = fs.readFileSync(path.join(ROOT, 'tools/build_site.js'), 'utf8');
ok(/img\/homes\//.test(bs) && /'webm', 'mp4', 'webp'/.test(bs), '1 tools/build_site.js publishes img/homes (WebM, MP4, still)');
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
ok(/webm\|mp4\)\$\/\.test\(url\.pathname\)\) return/.test(sw), '1 the service worker leaves the clips to the browser (range requests), so Safari plays them');
ok(fs.existsSync(path.join(ROOT, 'tools/render_home_clips.js')), '1 the clips can be made again: tools/render_home_clips.js');

async function open(b, w, theme, o) {
  o = o || {}; const mob = w < 700;
  const ctx = await b.newContext({ viewport: { width: w, height: mob ? 844 : 900 }, isMobile: mob, hasTouch: mob, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
  await routeThree(ctx); await ctx.route(/open\.er-api\.com|challenges\.cloudflare\.com|supabase\.co|google\.com\/s2/, r => r.abort());
  const p = await ctx.newPage(); p._errs = []; p.on('pageerror', e => p._errs.push(e.message));
  p._homes = []; p.on('request', r => { if (/img\/homes\//.test(r.url())) p._homes.push(r.url()); });
  await p.addInitScript((a) => {
    window.__viPlanStub = 'on';
    if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
    localStorage.setItem('vi-theme', a.theme); localStorage.setItem('vi_declined_demo', 'true');
  }, { theme });
  await p.goto(APP); await p.waitForTimeout(1500);
  await p.addStyleTag({ content: HIDE + (o.keepLogin ? '' : '#login-overlay{display:none!important}') });
  return p;
}
async function intoView(p) { await p.evaluate(() => document.getElementById('w-htypes').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); }
const info = (p) => p.evaluate(() => (window.viHomeClips ? viHomeClips.info() : null));
async function waitPlaying(p, ms) { const t0 = Date.now(); let I; while (Date.now() - t0 < (ms || 8000)) { I = await info(p); if (I && I.tiles.length === 6 && I.tiles.every(t => t.playing && t.t > 0.2)) return I; await p.waitForTimeout(250); } return I; }
const side = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

(async () => {
  const b = await chromium.launch(); const errs = [];
  try {
    // ── sign-in on top: nothing fetched ──
    {
      const p = await open(b, 390, 'dark', { keepLogin: true });
      await p.waitForTimeout(1200);
      const sf = await p.evaluate(() => (window.viHomeClips ? viHomeClips.info().surface : 'none'));
      ok(sf === 'login' && p._homes.length === 0, '2 with the sign-in card on top no clip or still is fetched (' + p._homes.length + ' requests, surface ' + sf + ')');
      errs.push(...p._errs); await p.context().close();
    }
    // ── 390 Night ──
    {
      const p = await open(b, 390, 'dark'); await intoView(p);
      const L = await p.evaluate(() => {
        const g = document.getElementById('w-htypes'), ts = [...g.querySelectorAll('.w-ht')];
        return { n: ts.length, canvases: g.querySelectorAll('canvas').length, names: ts.map(t => t.querySelector('.nm').textContent), cols: getComputedStyle(g).gridTemplateColumns.split(' ').length,
          tiles: ts.map(t => { const i = t.querySelector('.ico'), r = i.getBoundingClientRect(), s = getComputedStyle(i), v = i.querySelector('video'), im = i.querySelector('img.w-ht-still');
            return { type: t.dataset.type, tag: t.tagName, w: r.width, h: r.height, rad: parseFloat(s.borderTopLeftRadius), hidden: i.getAttribute('aria-hidden'), still: im && im.getAttribute('src'),
              v: v && { muted: v.muted && v.hasAttribute('muted'), loop: v.loop, auto: v.autoplay, inline: v.hasAttribute('playsinline'), controls: v.controls || v.hasAttribute('controls'), tab: v.tabIndex,
                srcs: [...v.querySelectorAll('source')].map(s => s.getAttribute('src') + '|' + s.type), poster: v.getAttribute('poster') } }; }) };
      });
      ok(L.n === 6 && L.names.join(',') === NAMES.join(','), '2 six tiles, labels unchanged: ' + L.names.join(', '));
      ok(L.cols === 3, '2 the same three-column grid');
      ok(L.canvases === 0, '2 no canvas (no live 3D model) in the grid');
      ok(L.tiles.every(t => t.tag === 'BUTTON' && t.hidden === 'true'), '2 tiles stay buttons; the picture is hidden from screen readers (the label names it)');
      ok(L.tiles.every(t => Math.abs(t.w / t.h - 4 / 3) < 0.03 && t.rad < Math.min(t.w, t.h) * 0.2), '2 each viewport is a 4:3 rectangle, not a circle (' + L.tiles.map(t => Math.round(t.w) + 'x' + Math.round(t.h) + ' r' + t.rad).join(', ') + ')');
      ok(L.tiles.every(t => t.still === 'img/homes/' + t.type + '-night.webp'), '2 each tile holds its Night still');
      ok(L.tiles.every(t => t.v && t.v.muted && t.v.loop && t.v.auto && t.v.inline && !t.v.controls && t.v.tab === -1), '2 each video is muted, loops, autoplays, plays inline, has no controls and takes no focus');
      ok(L.tiles.every(t => t.v && t.v.srcs.join(',') === 'img/homes/' + t.type + '-night.webm|video/webm,img/homes/' + t.type + '-night.mp4|video/mp4' && t.v.poster === 'img/homes/' + t.type + '-night.webp'), '2 WebM first, MP4 fallback, the still as poster (Night files)');
      const I = await waitPlaying(p);
      ok(I && I.tiles.every(t => t.playing && t.t > 0.2 && t.shot), '2 all six clips play (and the stills loaded): ' + (I && I.tiles.map(t => t.type + ' ' + t.t.toFixed(1) + 's').join(', ')));
      // ── 3. contrast: the Night still, house versus background ──
      const C = await p.evaluate(async () => {
        const im = new Image(); im.src = 'img/homes/terraced-night.webp'; await im.decode();
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const lum = (x0, y0, x1, y1) => { const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data, a = []; for (let i = 0; i < d.length; i += 4) a.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]); a.sort((p, q) => p - q); return a; };
        const W = c.width, H = c.height, mid = lum(W * 0.3 | 0, H * 0.2 | 0, W * 0.7 | 0, H * 0.75 | 0), cor = lum(0, 0, W * 0.15 | 0, H * 0.15 | 0);
        return { w: W, h: H, house: mid[Math.floor(mid.length * 0.9)], bg: cor[cor.length >> 1] };
      });
      ok(C.w === 320 && C.h === 240, '1 the stills are 320 x 240 (4:3, 2x a phone tile)');
      ok(C.house > 130 && C.house - C.bg > 110, '3 Night: the house is light on the dark plate (house ' + Math.round(C.house) + ', background ' + Math.round(C.bg) + ' of 255)');
      // ── 4. picking ──
      const st0 = await p.evaluate(() => state.houseType);
      await p.tap('#w-htypes .w-ht[data-type="detached"]'); await p.waitForTimeout(150);
      let pk = await p.evaluate(() => ({ on: [...document.querySelectorAll('#w-htypes .w-ht')].filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.type), w: _wHouse, st: state.houseType }));
      ok(pk.on.join() === 'detached' && pk.w === 'detached', '4 a tap picks that tile only');
      ok(pk.st === st0, '4 the saved house type is unchanged until Start (' + pk.st + ')');
      await p.focus('#w-htypes .w-ht[data-type="flat"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
      pk = await p.evaluate(() => ({ on: [...document.querySelectorAll('#w-htypes .w-ht')].filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.type), f: document.activeElement && document.activeElement.dataset.type }));
      ok(pk.on.join() === 'flat' && pk.f === 'flat', '4 keyboard: Enter on a focused tile picks it, focus stays on it');
      await p.focus('#w-htypes .w-ht[data-type="semi"]'); await p.keyboard.press(' '); await p.waitForTimeout(100);
      pk = await p.evaluate(() => [...document.querySelectorAll('#w-htypes .w-ht')].filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.type).join());
      ok(pk === 'semi', '4 keyboard: Space picks');
      await p.waitForTimeout(350);   // the ring eases in (0.18 s)
      const ring = await p.evaluate(() => getComputedStyle(document.querySelector('#w-htypes .w-ht[data-type="semi"] .ico')).boxShadow);
      ok(parseFloat((ring.match(/([\d.]+)px\s*$/) || [])[1] || 0) >= 1.5, '4 the picked viewport is ringed (' + ring + ')');
      ok(await side(p) <= 0, '7 390 Night: no sideways scroll');
      errs.push(...p._errs.map(e => '390 night: ' + e)); await p.context().close();
    }
    // ── 5. Daylight, and switching theme ──
    {
      const p = await open(b, 1100, 'light'); await intoView(p);
      let I = await waitPlaying(p);
      ok(I && I.tiles.every(t => t.still === 'img/homes/' + t.type + '-day.webp' && t.video === 'img/homes/' + t.type + '-day' && t.playing), '5 1100 Daylight: the Daylight stills and clips, playing');
      const dims = await p.evaluate(() => { const r = document.querySelector('#w-htypes .w-ht .ico').getBoundingClientRect(); return [r.width, r.height]; });
      ok(Math.abs(dims[0] / dims[1] - 4 / 3) < 0.03, '5 1100: 4:3 viewport (' + dims.map(Math.round).join(' x ') + ')');
      await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await p.waitForTimeout(300);
      I = await waitPlaying(p);
      ok(I && I.tiles.every(t => t.still === 'img/homes/' + t.type + '-night.webp' && t.video === 'img/homes/' + t.type + '-night' && t.playing), '5 switching to Night swaps the stills and clips');
      ok(await side(p) <= 0, '7 1100: no sideways scroll');
      await p.evaluate(() => { document.getElementById('welcome-overlay').style.display = 'none'; }); await p.waitForTimeout(400);
      ok(await p.evaluate(() => document.querySelectorAll('#w-htypes video').length) === 0, '2 closing the welcome frees all six videos');
      errs.push(...p._errs.map(e => '1100 day: ' + e)); await p.context().close();
    }
    // ── 6. reduced motion ──
    {
      const p = await open(b, 390, 'dark', { reduced: true }); await intoView(p); await p.waitForTimeout(800);
      const I = await info(p);
      const vids = await p.evaluate(() => document.querySelectorAll('#w-htypes video').length);
      ok(I && I.reduced && vids === 0 && I.tiles.every(t => t.shot && t.still === 'img/homes/' + t.type + '-night.webp'), '6 reduced motion: the still shows, no video is made (' + vids + ' videos)');
      ok(!p._homes.some(u => /\.(webm|mp4)$/.test(u)), '6 reduced motion: no clip is downloaded');
      errs.push(...p._errs.map(e => 'reduced: ' + e)); await p.context().close();
    }
    // ── 7. 320 px ──
    {
      const p = await open(b, 320, 'light'); await intoView(p); await waitPlaying(p, 4000);
      const r = await p.evaluate(() => { const g = document.getElementById('w-htypes').getBoundingClientRect(), i = document.querySelector('#w-htypes .w-ht .ico').getBoundingClientRect(); return { right: g.right, vw: innerWidth, w: i.width, h: i.height }; });
      ok(await side(p) <= 0 && r.right <= r.vw, '7 320 Daylight: no sideways scroll, the grid fits (' + Math.round(r.w) + ' x ' + Math.round(r.h) + ' tiles)');
      errs.push(...p._errs.map(e => '320: ' + e)); await p.context().close();
    }
    ok(errs.length === 0, '7 no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { fails++; console.log('FAIL: script error', e); }
  await b.close();
  console.log(fails ? `FAILURES ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
