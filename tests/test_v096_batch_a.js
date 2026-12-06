// Owner's batch A, 1 Dec 2026 (voice-dictated; docs/QUEUE.md): Net worth in 3D, Key, tile corners, Budget tile.
// Every removal holds on every layout (owner, 1 Dec: "that applies to each layout every time"): checked at 390, 820 and 1100 in Night and Daylight.
//  A1 the hint line "Tap a column to read it, drag to turn it, pinch or scroll to zoom" is gone from Net worth in 3D (and the same hint on Net worth progress)
//  A2 two bullets with small teal diamonds: what you own stands on the gold line, what you owe hangs below it
//  A3 the Key is above History, Goals and Snapshots, in its own pill, with two chevrons pulsing teal (still under reduced motion)
//  A4 circular zoom icons like the House Builder's; the rotate button is gone
//  A5 an expand button with the House Builder's icon; it fills the screen, flips to the inward-arrows collapse icon, Escape and a second tap close it
//  A6 "15 / 50 achieved" bottom right of the Financial Freedom Roadmap tile, the slash in teal
//  A7 Skipped and Locked sit below Standard, Big milestone and Graduation
//  A8 the cut corners (top right, bottom left) get a stroke like the bottom right, on every tile kind
//  A9 Open budget: the Forecast button's size and style, bottom right of the Cash flow tile
//  A10 Budget tab: no "Zero-based budget, income, spending, saving = 0" line, nothing under "Every pound accounted for"
// Run: node tests/test_v096_batch_a.js
const vi = require('./lib/vi');
const routeThree = require('./three_route');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  for (const th of ['dark', 'light']) for (const w of [390, 820, 1100]) {
    const t = th + ' ' + w + 'px';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 }); await routeThree(ctx);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((tt) => { localStorage.setItem('vi-theme', tt); localStorage.setItem('vi_declined_demo', 'true'); }, th);
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => showTab('overview')); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => {
      const txt = (sel) => { const e = document.querySelector(sel); return e ? e.innerText : ''; };
      const heroT = txt('#nw3d-hero'), trkT = txt('#nw3d-trk-card');
      const lis = [...document.querySelectorAll('#nw3d-hero .nw3d-bullets li')];
      const diamond = lis[0] ? getComputedStyle(lis[0], '::before') : null;
      const det = document.querySelector('#nw3d-hero .nw3d-legend-wrap'), more = document.getElementById('nw3d-hero-more'), sum = det && det.querySelector('summary');
      const chev = det ? [...det.querySelectorAll('.nw3d-chev .vi-ic')] : [];
      const hud = [...document.querySelectorAll('#nw3d-hero-stage .nw3d-hud button')];
      const full = document.querySelector('#nw3d-hero-stage [data-z="full"]');
      const hb = document.querySelector('#hud-full use') || null;
      const R = (e) => { const x = e.getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, b: x.bottom, w: x.width, h: x.height }; };
      const card = document.getElementById('fire-roadmap-card'), prog = document.getElementById('fire-progress-txt'), sl = prog && prog.querySelector('.fr-sl');
      const std = [...document.querySelectorAll('#fire-roadmap-card .fr-legend span')].find((s) => /^\s*Standard/.test(s.textContent)), skip = [...document.querySelectorAll('#fire-roadmap-card .fr-legend span')].find((s) => /^\s*Skipped/.test(s.textContent));
      const open = document.querySelector('#ov-cf-card .cf-open-btn'), fc = document.getElementById('nw3d-fc'), cfCard = document.querySelector('#ov-cf-card .ov-chart-card') || document.getElementById('ov-cf-card');
      const after = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e, '::after') : null; };
      const ac = after('#fire-roadmap-card');
      return {
        heroHint: /Tap a column|drag to turn|pinch or scroll/i.test(heroT), trkHint: /Tap or hover a month|drag to turn it/i.test(trkT), nLi: lis.length, liTxt: lis.map((l) => l.textContent),
        dia: diamond ? { c: diamond.content, bg: diamond.backgroundColor, tr: diamond.transform } : null,
        tealRgb: getComputedStyle(document.documentElement).getPropertyValue('--teal').trim(),
        keyBeforeMore: !!(det && more && (det.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING)), pill: sum ? { br: parseFloat(getComputedStyle(sum).borderTopLeftRadius), bw: getComputedStyle(sum).borderTopWidth } : null,
        nChev: chev.length, chevAnim: chev[0] ? getComputedStyle(chev[0]).animationName : '',
        hud: hud.map((h) => ({ z: h.getAttribute('data-z'), br: getComputedStyle(h).borderRadius, w: R(h).w, h: R(h).h, disc: getComputedStyle(h, '::before').backgroundColor, ic: (h.querySelector('use') || {}).getAttribute ? h.querySelector('use').getAttribute('href') : '' })),
        reset: !!document.querySelector('#nw3d-hero-stage [data-z="reset"]'), fullIc: full && full.querySelector('use').getAttribute('href'), hbIc: hb && hb.getAttribute('href'),
        cut: ac ? { content: ac.content, bgi: ac.backgroundImage, pos: ac.position } : null,
        prog: prog ? { txt: prog.textContent.trim(), aria: prog.getAttribute('aria-label'), slash: sl ? getComputedStyle(sl).color : '', teal: (() => { const d = document.createElement('i'); d.style.color = 'var(--teal)'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; })(), r: R(prog), card: R(card), legend: R(document.querySelector('#fire-roadmap-card .fr-legend')) } : null,
        order: std && skip ? { std: R(std), skip: R(skip) } : null,
        open: open ? { r: R(open), fs: getComputedStyle(open).fontSize, ff: getComputedStyle(open).fontFamily, txt: open.textContent.trim(), col: getComputedStyle(open).color, seg: R(open.closest('.nw3d-seg')) } : null,
        fc: fc ? { r: R(fc), fs: getComputedStyle(fc).fontSize, ff: getComputedStyle(fc).fontFamily, seg: R(fc.closest('.nw3d-seg')) } : null,
        cfCard: cfCard ? R(cfCard) : null,
        kpiAfter: (() => { const k = document.querySelector('.ov-kpi'); return k ? getComputedStyle(k, '::after').backgroundImage.split('linear-gradient').length - 1 : 0; })()
      };
    });
    ok(!r.heroHint && !r.trkHint, t + ': the "tap a column / drag to turn / pinch or scroll" hint is gone from Net worth in 3D and Net worth progress');
    ok(r.nLi === 2 && /gold line/.test(r.liTxt[0]) && /hangs below/.test(r.liTxt[1]) && r.dia && r.dia.c !== 'none' && /^rgb/.test(r.dia.bg), t + ': two bullets with teal diamonds: ' + JSON.stringify(r.liTxt));
    ok(r.keyBeforeMore && r.pill && r.pill.br >= 16 && r.pill.bw !== '0px' && r.nChev === 2 && r.chevAnim && r.chevAnim !== 'none', t + ': the Key is above History, Goals and Snapshots, in its own pill, two pulsing chevrons');
    const z = r.hud.map((h) => h.z).join(',');
    ok(z === 'in,out,full' && !r.reset && r.hud.every((h) => h.br === '50%' && h.w >= 44 && h.h >= 44) && r.hud[0].ic === '#vi-zoom-in' && r.hud[1].ic === '#vi-zoom-out', t + ': circular zoom in / zoom out / expand, no rotate button (' + z + ')');
    {   // the disc behind each icon: Daylight is a light disc, Night a dark one, the glyph readable on it (3:1)
      const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number), f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
      const g = th === 'light' ? [24, 85, 80] : [68, 192, 185], L = (a, c) => (Math.max(a, c) + .05) / (Math.min(a, c) + .05);
      ok(r.hud.every((h) => L(lum('rgb(' + g.join(',') + ')'), lum(h.disc)) >= 3), t + ': the zoom and expand icons are readable on their discs (>= 3:1), discs ' + r.hud.map((h) => h.disc).join(' '));
    }
    ok(r.fullIc === '#vi-fullscreen' && r.fullIc === r.hbIc, t + ': the expand icon is the House Builder one (' + r.fullIc + ')');
    ok(r.prog && /^\d+ \/ 50 achieved/.test(r.prog.txt) && /^\d+ of 50 achieved/.test(r.prog.aria) && (r.prog.slash === r.prog.teal || (/light/.test(t) && r.prog.slash === 'rgb(10, 124, 112)')), t + ': "' + (r.prog && r.prog.txt) + '" with the slash in teal');
    ok(r.prog && r.prog.r.t >= r.prog.legend.b - 1 && r.prog.card.r - r.prog.r.r < 32 && r.prog.card.b - r.prog.r.b < 40, t + ': the count is bottom right of the roadmap tile');
    ok(r.order && r.order.skip.t > r.order.std.t + 4, t + ': Skipped and Locked are below Standard, Big milestone and Graduation');
    ok(r.cut && r.cut.content !== 'none' && (r.cut.bgi.match(/linear-gradient/g) || []).length === 8 && /to (top right|right top)/.test(r.cut.bgi), t + ': the roadmap tile draws its corner strokes (8 layers)');
    ok(r.kpiAfter === 8, t + ': small tiles (KPI) draw them too (' + r.kpiAfter + ' layers)');
    ok(r.open && r.fc && r.open.txt === 'Open budget' && r.open.r.h === r.fc.r.h && r.open.fs === r.fc.fs && r.open.ff === r.fc.ff && r.open.seg.h === r.fc.seg.h, t + ': Open budget is the Forecast button size and style (' + (r.open && r.open.r.h) + ' x ' + (r.fc && r.fc.r.h) + ' px, ' + (r.open && r.open.fs) + ')');
    ok(r.open && r.cfCard && r.cfCard.r - r.open.seg.r < 40 && r.cfCard.b - r.open.seg.b < 44, t + ': Open budget is bottom right of the Cash flow tile');
    // the corner stroke is really drawn: sample the top right cut of the roadmap tile
    const px = await p.evaluate(async () => {
      const card = document.getElementById('fire-roadmap-card'); card.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 400));
      const x = card.getBoundingClientRect(); return { x: x.right, y: x.top };
    });
    const png = await p.screenshot({ clip: { x: Math.round(px.x) - 20, y: Math.round(px.y), width: 20, height: 20 } });
    const mx = await p.evaluate(async (b64) => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const g = c.getContext('2d'); g.drawImage(bm, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let best = 0; for (let i = 0; i < d.length; i += 4) best = Math.max(best, Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2])); return best; }, png.toString('base64'));
    ok(mx > 40, t + ': a stroke is visible in the roadmap tile\'s top right corner (colour spread ' + mx + ')');
    // expand button
    const vp = { w, h: 900 };
    await p.evaluate(() => document.getElementById('nw3d-hero-stage').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
    await p.click('#nw3d-hero-stage [data-z="full"]'); await p.waitForTimeout(500);
    const f1 = await p.evaluate(() => { const st = document.getElementById('nw3d-hero-stage'), x = st.getBoundingClientRect(), u = st.querySelector('[data-z="full"] use'), bn = st.querySelector('[data-z="full"]'); return { cls: st.classList.contains('nw3d-full'), pos: getComputedStyle(st).position, w: x.width, h: x.height, ic: u.getAttribute('href'), pr: bn.getAttribute('aria-pressed'), cw: document.getElementById('nw3d-hero-cv').getBoundingClientRect().width }; });
    ok(f1.cls && f1.pos === 'fixed' && Math.abs(f1.w - vp.w) < 2 && Math.abs(f1.h - vp.h) < 2 && f1.ic === '#vi-collapse' && f1.pr === 'true' && f1.cw > vp.w - 4, t + ': expand fills the screen and flips to the collapse icon (' + Math.round(f1.w) + 'x' + Math.round(f1.h) + ', ' + f1.ic + ')');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const f2 = await p.evaluate(() => { const st = document.getElementById('nw3d-hero-stage'); return { cls: st.classList.contains('nw3d-full'), ic: st.querySelector('[data-z="full"] use').getAttribute('href') }; });
    ok(!f2.cls && f2.ic === '#vi-fullscreen', t + ': Escape closes it and the icon goes back');
    await p.click('#nw3d-hero-stage [data-z="full"]'); await p.waitForTimeout(300); await p.click('#nw3d-hero-stage [data-z="full"]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.getElementById('nw3d-hero-stage').classList.contains('nw3d-full')), t + ': a second tap on the same button closes it');
    // the Wealth Roadmap count: slash teal, digits not; no CSS leaked into the page as text
    {
      const w2 = await p.evaluate(() => { showTab('achievements'); const c = document.getElementById('wr-count'); renderAchievements(); const sl = c.querySelector('.fr-sl'), n = c.querySelector('b'); const stray = [...document.body.childNodes].some((n2) => n2.nodeType === 3 && /\.wr-count|\{[^}]*font-weight/.test(n2.textContent)); return { txt: c.textContent.trim(), sl: sl && getComputedStyle(sl).color, n: n && getComputedStyle(n).color, stray }; });
      ok(/^\d+ \/ 50 achieved$/.test(w2.txt) && w2.sl && w2.n && w2.sl !== w2.n && !w2.stray, t + ': Wealth Roadmap count "' + w2.txt + '", slash teal and the digits not, no stray CSS text in the page');
    }
    // Budget tab
    await p.evaluate(() => showTab('budget')); await p.waitForTimeout(800);
    await p.evaluate(() => { window.bdState = function () { const m = cfModel(); return { m: m, assigned: m.tIn, left: 0, st: 'zero' }; }; bdRenderZero(); });
    const bd = await p.evaluate(() => ({ t: document.getElementById('tab-budget').innerText, big: (document.querySelector('#bd-zero .bd-big') || {}).textContent || '', msg: !!document.querySelector('#bd-zero .bd-msg') }));
    ok(!/zero-based budget/i.test(bd.t.replace(/Every pound accounted for[^\n]*\n[^\n]*zero-based budget is balanced\.?/i, '')) && !/income\s*[−-]\s*spending\s*[−-]\s*saving/i.test(bd.t) && !/nothing is left to chance/i.test(bd.t), t + ': no "Zero-based budget / Income - spending - saving = 0" line on the Budget tab');
    ok(/Every pound accounted for/.test(bd.big) && !bd.msg, t + ': under "Every pound accounted for" there is no explanation line');
    ok(errs.length === 0, t + ': no page errors ' + errs.slice(0, 2).join(' '));
    await ctx.close();
  }
  // the chevrons stay still under reduced motion, the Key still works
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' }); await routeThree(ctx);
    const p = await ctx.newPage(); await p.addInitScript(() => { localStorage.setItem('vi_declined_demo', 'true'); });
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    const a = await p.evaluate(() => getComputedStyle(document.querySelector('#nw3d-hero .nw3d-chev .vi-ic')).animationName);
    ok(a === 'none', 'reduced motion: the Key chevrons do not pulse (' + a + ')');
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
