// Owner's batch E, 1 Dec 2026 (docs/QUEUE.md line 19). House Builder tab + floating buttons, 390/820/1100, Night and Daylight.
//  E1 Level pills use pack icons   E2 lock = pack lock (pills + Pro overlay)   E3/E4 more space between pills and under the title
//  E5 gold corner brackets round the Laymora line   E6/E7 "Home type" top right, name in full, pictogram far right
//  E8/E9 Milestones tile (right) and Deposit account tile (left), same height   E10/E11 Feedback and Add debt follow the footer down
//  E12 the eye is an "i" that opens a dialog (focus trap, Escape)
// Run: node tests/test_v096_batch_e.js
const vi = require('./lib/vi');
const routeThree = require('./three_route');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  for (const th of ['dark', 'light']) for (const w of [390, 412, 430, 820, 1100]) {
    const t = th + ' ' + w + 'px';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); await routeThree(ctx);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((tt) => { localStorage.setItem('vi-theme', tt); localStorage.setItem('vi_declined_demo', 'true'); }, th);
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => showTab('house')); await p.waitForTimeout(1800);
    const r = await p.evaluate(() => {
      const R = (e) => { const x = e.getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, b: x.bottom, w: x.width, h: x.height }; };
      const pills = [...document.querySelectorAll('#hb-levels .hb-lv')];
      const locks = document.querySelectorAll('#hb-levels .hb-lv-lk').length; const hrefs = pills.map((x) => { const u = x.querySelector('.hb-lv-ic use'); return u ? u.getAttribute('href') : ''; });
      const gaps = pills.slice(1).map((x, i) => R(x).l - R(pills[i]).r);
      const title = document.querySelector('#tab-house h2, #tab-house .card-title, #tab-house .tab-title'); const row = document.getElementById('hb-levels');
      const pw = document.querySelector('.hb-powered'), pcs = getComputedStyle(pw);
      const chip = document.getElementById('hbt-chip'), scene = document.getElementById('house-scene'), tok = chip.querySelector('.hbt-chip-tok'), txt = chip.querySelector('.hbt-chip-txt');
      const twin = document.querySelector('#hb-hud .hb-twin'); const da = twin && twin.querySelector('.hb-dacct'), ms = twin && twin.querySelector('.hb-pg-tl');
      const info = document.getElementById('hud-info'), ids = [...document.querySelectorAll('#hud-bar-house button')].map((x) => x.id);
      const ov = document.querySelector('#house-pro-lock, .hb-prolock, #hb-pro-ov'); 
      return { hrefs, locks, gaps, rowTop: R(row).t, titleB: title ? R(title).b : null, pwBg: pcs.backgroundImage.split('linear-gradient').length - 1,
        chipRight: R(scene).r - R(chip).r, chipTop: R(chip).t - R(scene).t, tokRight: R(chip).r - R(tok).r, tokAfter: R(tok).l >= R(txt).r - 1, txt: txt.textContent.replace(/\s+/g, ' ').trim(), trunc: [...txt.querySelectorAll('*')].some((e) => e.scrollWidth > e.clientWidth + 1),
        twin: !!twin, da: da && R(da), ms: ms && R(ms), info: !!info, infoSz: info && [R(info).w, R(info).h], ids, eye: !!document.getElementById('hud-eye'),
        homeLbl: /Home type/.test(chip.textContent + chip.getAttribute('aria-label') + document.body.innerHTML.slice(0, 0)) && !/House type/i.test(document.getElementById('tab-house').textContent + (chip.getAttribute('aria-label') || '') + (document.getElementById('htypes') ? document.getElementById('htypes').getAttribute('aria-label') : '')) };
    });
    ok(r.hrefs.length === 3 && r.hrefs.join() === '#vi-brick-wall,#vi-mortgage,#vi-rocket' && r.locks === 2, t + ': Level pills use pack icons (' + r.hrefs.join(',') + ')');
    ok(r.gaps.every((g) => g >= (w < 700 ? 12 : 14)), t + ': more space between the Level pills (' + r.gaps.map(Math.round).join(',') + ' px)');
    ok(r.pwBg >= 8, t + ': Laymora line has gold corner brackets (' + r.pwBg + ' layers)');
    ok(r.chipRight >= 0 && r.chipRight <= 14 && r.chipTop >= 0 && r.chipTop <= 8 && r.tokAfter && r.tokRight <= 4, t + ': Home type control top right, pictogram far right (' + Math.round(r.chipRight) + ',' + Math.round(r.chipTop) + ',' + Math.round(r.tokRight) + ')');
    ok(!r.trunc && /Terraced/.test(r.txt), t + ': name in full ("' + r.txt + '")');
    ok(r.homeLbl, t + ': "Home type" wording, no "House type"');
    ok(r.twin && r.da && r.ms && (w <= 480 ? r.ms.t >= r.da.b - 1 : r.da.r <= r.ms.l + 1 && r.ms.l > r.da.l && Math.abs(r.da.h - r.ms.h) < 2 && Math.abs(r.da.t - r.ms.t) < 2), t + ': Deposit account left, Milestones right, same height (stacked, Deposit first, up to 480) (' + (r.da ? Math.round(r.da.h) + '/' + Math.round(r.ms.h) : '') + ')');
    ok(r.info && !r.eye && r.ids.join(',') === 'hud-info,hud-zoom-out,hud-zoom-in,hud-orbit-toggle,hud-full' && r.infoSz[0] >= 44 && r.infoSz[1] >= 44, t + ': the eye is now an i button (' + r.ids.join(',') + ')');
    // every type name in full at this width
    const names = await p.evaluate(async () => { const out = []; for (const n of ['Semi-detached', 'Manor house']) { const el = document.querySelector('#hbt-chip .hbt-chip-txt b'); const old = el.textContent; el.textContent = n; const c = document.getElementById('hbt-chip'), s = document.getElementById('house-scene'); out.push({ n, trunc: el.scrollWidth > el.clientWidth + 1, inside: c.getBoundingClientRect().left >= s.getBoundingClientRect().left && c.getBoundingClientRect().right <= s.getBoundingClientRect().right + 1 }); el.textContent = old; } return out; });
    ok(names.every((x) => !x.trunc && x.inside), t + ': Semi-detached and Manor house show in full ' + JSON.stringify(names));
    // dialog
    const d = await p.evaluate(async () => { const bt = document.getElementById('hud-info'); bt.focus(); bt.click(); await new Promise((r) => setTimeout(r, 80));
      const dlg = document.querySelector('#hb-info-ov [role=dialog]'); if (!dlg) return { none: true };
      const fs = [...dlg.querySelectorAll('button')], active = document.activeElement; const inside = dlg.contains(active);
      const last = fs[fs.length - 1]; last.focus(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })); const wrapped = fs[0] === document.activeElement;
      const txt = dlg.innerText, lab = !!document.getElementById(dlg.getAttribute('aria-labelledby') || 'x'); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); const closed = !document.getElementById('hb-info-ov');
      return { modal: dlg.getAttribute('aria-modal'), lab, inside, wrapped, closed, back: document.activeElement === bt, txt: /viewport/i.test(txt) && /Pinch|scroll/i.test(txt) && !/—/.test(txt) }; });
    ok(!d.none && d.modal === 'true' && d.lab && d.inside && d.wrapped && d.closed && d.back && d.txt, t + ': the i dialog opens, traps focus, Escape closes and returns focus ' + JSON.stringify(d));
    // buttons follow the footer
    const f = await p.evaluate(async () => { const fb = document.getElementById('vi-fb-btn'), fab = document.getElementById('debt-fab'); const rr = (e) => e.getBoundingClientRect(); showTab('debt'); await new Promise((r) => setTimeout(r, 400));
      const ft = document.getElementById('app-footer'); const a = { fb: rr(fb).bottom, fab: rr(fab).bottom, fabVis: rr(fab).width > 0 };
      document.documentElement.style.setProperty('--ft-shift', '30px'); await new Promise((r) => setTimeout(r, 900)); const bb = { fb: rr(fb).bottom, fab: rr(fab).bottom };
      document.documentElement.style.removeProperty('--ft-shift'); return { a, bb, fabAbove: rr(fab).bottom <= rr(fb).top + 1, lbl: fab.textContent.trim(), h: rr(fab).height, w: rr(fab).width }; });
    ok(f.a.fabVis && f.fabAbove && /Add debt/.test(f.lbl) && f.h >= 44, t + ': Add debt pill is visible, above Feedback (' + f.lbl + ', ' + Math.round(f.w) + 'x' + Math.round(f.h) + ')');
    ok(f.bb.fb - f.a.fb >= 28 && Math.abs((f.bb.fb - f.a.fb) - (f.bb.fab - f.a.fab)) < 1.5, t + ': both follow the footer down by the same distance (' + Math.round(f.bb.fb - f.a.fb) + ', ' + Math.round(f.bb.fab - f.a.fab) + ')');
    const ov = await p.evaluate(async () => { const f = document.getElementById('debt-fab'), out = []; for (const y of [0, 300, 600, 1200, 99999]) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 300)); const R = f.getBoundingClientRect(), vis = getComputedStyle(f).visibility !== 'hidden';
      const hit = [...document.querySelectorAll('#tab-debt h2,#tab-debt h3,#tab-debt .card-lbl,#tab-debt button:not(#debt-fab)')].filter((e) => { const q = e.getBoundingClientRect(); return vis && e.getClientRects().length && q.left < R.right && q.right > R.left && q.top < R.bottom && q.bottom > R.top; }).length; out.push(hit); } return out; });
    ok(ov.every((x) => x === 0), t + ': the Add debt pill never covers a heading or button at any scroll position (' + ov.join(',') + ')');
    // Pedro's final review: pill branded on desktop, drops with the footer even under the sync banner, Milestones header at the floor
    const x = await p.evaluate(async () => { showTab('debt'); await new Promise((r) => setTimeout(r, 300)); const fab = document.getElementById('debt-fab'), cs = getComputedStyle(fab);
      const probe = (v, prop) => { const d = document.createElement('i'); d.style[prop] = v; document.body.appendChild(d); const c = getComputedStyle(d)[prop]; d.remove(); return c; };
      const bg = cs.backgroundColor, col = cs.color; const bn = document.createElement('div'); bn.id = 'sync-banner'; document.body.appendChild(bn); document.documentElement.style.setProperty('--ft-shift', '30px'); await new Promise((r) => setTimeout(r, 900));
      const tr = [getComputedStyle(fab).transform, getComputedStyle(document.getElementById('vi-fb-btn')).transform]; bn.remove(); document.documentElement.style.removeProperty('--ft-shift');
      showTab('house'); await new Promise((r) => setTimeout(r, 600)); const ms = document.querySelector('#hb-hud .hb-twin .hb-pg-ms');
      return { bgOk: bg === probe('var(--panel)', 'backgroundColor'), colOk: col === probe('var(--red)', 'color'), tr, msFs: ms ? parseFloat(getComputedStyle(ms).fontSize) : 0 }; });
    ok(x.bgOk && x.colOk, t + ': the Add debt pill is branded (panel fill, red text) at every width');
    ok(x.tr.every((v) => v === 'none' || v === 'matrix(1, 0, 0, 1, 0, 0)'), t + ': under the sync banner both floating buttons stay put when the footer folds (' + x.tr.join(' | ') + ')');
    ok(x.msFs >= 10.5, t + ': the Milestones header is at the type floor (' + x.msFs + ' px)');
    ok(errs.length === 0, t + ': no page errors ' + errs.slice(0, 2).join(' '));
    await ctx.close();
  }
  {
    const ctx = await b.newContext({ viewport: { width: 320, height: 800 } }); await routeThree(ctx); const p = await ctx.newPage();
    await p.addInitScript(() => { localStorage.setItem('vi_declined_demo', 'true'); }); await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' }); await p.evaluate(() => showTab('house')); await p.waitForTimeout(1800);
    const c = await p.evaluate(() => { const nm = document.querySelector('#hbt-chip .hbt-chip-txt b'); nm.textContent = 'Semi-detached'; const chev = document.querySelector('#hbt-chip .hbt-chip-chev'), R = (e) => e.getBoundingClientRect();
      return { chev: getComputedStyle(chev).display, over: getComputedStyle(chev).display !== 'none' && R(chev).left < R(nm).right - 0.5, trunc: nm.scrollWidth > nm.clientWidth + 1 }; });
    ok(!c.over && !c.trunc, '320px: "Semi-detached" is whole and the chevron never overlaps it (' + JSON.stringify(c) + ')');
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
