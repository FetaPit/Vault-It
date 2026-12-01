// v0.96 round 2 items 60 to 70 (owner, 1 Dec 2026): Debt tab tidy. 390 / 820 / 1100, Night and Daylight.
require('./lib/vi');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = (theme) => {
  localStorage.setItem('vi-theme', theme); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ email: 't@t.com', name: 'T' }));
  localStorage.setItem('pos_debt1', JSON.stringify({ debts: [
    { id: 1, name: 'A very long credit card name for testing truncation', original: 1000, balance: 900, rate: 24, min: 50, type: 'credit' },
    { id: 2, name: 'Zopa loan', original: 1200, balance: 1000, rate: 8, min: 60, type: 'personal' },
    { id: 3, name: 'Overdraft', original: 800, balance: 800, rate: 39.9, min: 20, type: 'overdraft' }] }));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const theme of ['dark', 'light']) for (const w of [390, 820, 1100]) {
    const tag = theme + ' ' + w + ': ';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 700, hasTouch: w < 700, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(tag + e.message));
    await p.addInitScript(seed, theme); await p.goto(require('./lib/vi').FILE_URL); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#sync-banner,#trial-banner,#pro-offer-modal{display:none!important}' });
    await p.evaluate(() => showTab('debt')); await p.waitForTimeout(900);
    const R = await p.evaluate(() => {
      const $ = s => document.querySelector(s), r = e => e && e.getBoundingClientRect();
      const methods = $('.debt-methods'), grid = $('.debt-card-grid'), a = $('#debt-method-btn-avalanche'), sn = $('#debt-method-btn-snowball');
      const cards = [...document.querySelectorAll('#debt-list-el [data-did]')], first = cards[0];
      const fab = $('#debt-fab'), fb = $('#vi-fb-btn'), buy = $('.debt-buy-btn');
      const cells = [...document.querySelectorAll('#debt-interest-panel .g2>div')];
      const title = $('#tab-debt .ov-chart-card .ov-chart-title');
      const hd = first && first.querySelector('.debt-card-hd'), mx = first && first.querySelector('.debt-max'), del = first && first.querySelector('.debt-del'), flip = first && first.querySelector('.debt-flip');
      const add = $('#debt-add-bottom'), lastCard = cards[cards.length - 1];
      return {
        title: title && title.textContent, titleCls: title && title.parentNode.className,
        mw: [r(a).width, r(sn).width, r(methods).width], mh: r(a).height, gap: grid ? r(grid).top - r(methods).bottom : null,
        addAfter: !!(lastCard.compareDocumentPosition(add) & 4), addTop: r(add).top, lastBottom: r(lastCard).bottom, addH: r(add).height,
        fab: fab && { off: fab.classList.contains('debt-fab-off'), disp: getComputedStyle(fab).display, vis: getComputedStyle(fab).visibility, b: r(fab).bottom, t: r(fab).top, w: r(fab).width, r: r(fab).right, bc: getComputedStyle(fab).borderTopColor },
        fb: fb && { t: r(fb).top, disp: getComputedStyle(fb).display }, vh: innerHeight, vw: innerWidth,
        buyH: buy && r(buy).height, cellsTop: cells.map(c => Math.round(r(c).top)), cellsLeft: cells.map(c => Math.round(r(c).left)),
        gold: getComputedStyle($('#tab-debt')).getPropertyValue('--gold').trim(),
        paint: $('#debt-list-el').textContent.includes('🎨'), flipGlyph: $('#debt-list-el').textContent.includes('⟲'),
        ctl: mx && del && { mxx: r(mx).left, delx: r(del).left, mxw: r(mx).width, delw: r(del).width, dright: r(del).right, hdr: r(hd).right, order: !!(mx.compareDocumentPosition(del) & 4) },
        flipPos: flip && { right: r(flip).right, bottom: r(flip).bottom, cr: r(first.querySelector('.cc3')).right, cb: r(first.querySelector('.cc3')).bottom, w: r(flip).width },
        ttop: r(title).top, mtop: r(methods).top, ainterest: r($('#debt-interest-panel')).top,
        pressed: [a.getAttribute('aria-pressed'), sn.getAttribute('aria-pressed')],
        sw: document.documentElement.scrollWidth <= innerWidth + 1,
        oldBtns: !!$('#tab-debt .ov-chart-hd .btn-add-data'),
      };
    });
    ok(R.title === 'Your plan' && /ov-chart-hd/.test(R.titleCls), tag + '"Your plan" is an ov-chart-hd tile title');
    if (w < 1024) {
    ok(Math.abs(R.mw[0] - R.mw[2] / 2) < 8 && Math.abs(R.mw[1] - R.mw[2] / 2) < 8 && R.mh >= 43, tag + 'Avalanche and Snowball are about 50% each, 44 high ' + R.mw.map(Math.round));
      ok(R.gap >= 0 && R.gap <= 16, tag + 'cards sit within 16px under the switch (gap ' + Math.round(R.gap) + ')');
      ok(R.pressed[0] === 'true' && R.pressed[1] === 'false', tag + 'aria-pressed follows the method');
      ok(R.addAfter && R.addTop >= R.lastBottom - 1 && R.addH >= 43, tag + 'Add debt button below the last card');
      ok(!R.oldBtns, tag + 'Add debt left the tile header');
    } else {   // desktop keeps the old arrangement (owner, 1 Dec 2026)
      ok(Math.abs(R.mtop - R.ttop) < 30 && Math.abs(R.addTop - R.ttop) < 30 && R.ainterest > R.mtop, tag + 'desktop: title, methods and Add debt share a row above the interest panel');
      ok(R.pressed[0] === 'true' && R.pressed[1] === 'false', tag + 'aria-pressed follows the method');
    }
    if (w < 1024) {
      ok(R.fab && R.fab.disp !== 'none' && (R.fab.vis !== 'hidden' || R.fab.off) && R.fab.b <= R.vh && R.fab.w >= 44, tag + 'floating Add debt shown, in view');
      if (R.fb && R.fb.disp !== 'none') ok(R.fab.b <= R.fb.t - 8, tag + 'FAB sits above the feedback button (' + Math.round(R.fab.b) + ' <= ' + Math.round(R.fb.t - 8) + ')');
      ok(R.vw - R.fab.r >= 12, tag + 'FAB inside the right edge');
    } else ok(R.fab.disp !== 'none', tag + 'the floating Add debt pill shows on desktop too (batch E, owner 1 Dec 2026)');
    ok(R.buyH && Math.round(R.buyH) === 36, tag + '+ Purchase is 36 high (' + R.buyH + ')');
    ok(R.cellsTop[0] === R.cellsTop[1] && R.cellsLeft[1] > R.cellsLeft[0], tag + 'interest cells side by side');
    if (theme === 'light') ok(R.gold.toUpperCase() === '#8A6A0A', tag + 'Daylight gold ' + R.gold);
    ok(!R.paint && !R.flipGlyph, tag + 'no paint icon and no flip glyph');
    ok(R.ctl && R.ctl.order && R.ctl.mxx < R.ctl.delx && Math.abs(R.ctl.mxw - 28) < 1 && Math.abs(R.ctl.delw - 28) < 1 && R.ctl.hdr - R.ctl.dright < 2, tag + 'Maximise then Delete, 28px, top right');
    ok(R.flipPos && R.flipPos.w === 28 && R.flipPos.cr - R.flipPos.right < 14 && R.flipPos.cb - R.flipPos.bottom < 14 && R.flipPos.right <= R.flipPos.cr, tag + 'Flip icon bottom right of the card');
    ok(R.sw, tag + 'no sideways scroll');
    if (w === 390) {   // Maximise opens the big card with edit design
      await p.click('#debt-list-el [data-did="1"] .debt-max'); await p.waitForTimeout(300);
      const M = await p.evaluate(() => { const o = document.getElementById('cc-max'); return o && { w: o.querySelector('.hbc').getBoundingClientRect().width, edit: /Edit card design/.test(o.textContent), flip: !!o.querySelector('.debt-flip'), buy: /\+ Purchase/.test(o.textContent) }; });
      ok(M && M.edit && M.flip && M.buy && M.w <= 390, tag + 'Maximise view has flip, purchase and Edit card design');
      await p.keyboard.press('Escape'); await p.waitForTimeout(100);
      ok(await p.evaluate(() => !document.getElementById('cc-max')), tag + 'Escape closes Maximise');
      await p.click('#debt-method-btn-snowball'); await p.waitForTimeout(300);
      const o = await p.evaluate(() => [...document.querySelectorAll('#debt-list-el [data-did]')].map(e => e.getAttribute('data-did')).join(''));
      ok(o === '312', tag + 'Snowball order by smallest balance on the cards (' + o + ')');
    }
    await ctx.close();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join('|'));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
