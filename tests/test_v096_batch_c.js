// Owner's batch C, 1 Dec 2026 (voice-dictated; docs/QUEUE.md batch C line): Wealth inventory and Liabilities tiles in one shape.
// At 390, 820 and 1100 px, Night and Daylight:
//  C1/C2/C14  the photo, image search, icon and 3D tools are on every tile from the start (no tap or hover first), so a photo or model is changed in place
//  C4-C6/C10  the expand button is the House Builder's icon, bigger, bottom right of the viewport, on every tile
//  C7-C9      the red X is top right on both; Liabilities lose the "Remove" word and the X at the bottom
//  C11/C12    no name label and no price inside a viewport; the name and the price are on the tile
//  C13/C15    the same title size on both, the same shape (running costs and the like only on Liabilities)
//  C3         the Bitcoin B is smaller and tilted like the real logo
// Run: node tests/test_v096_batch_c.js
const vi = require('./lib/vi');
const routeThree = require('./three_route');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  for (const th of ['dark', 'light']) for (const w of [390, 820, 1100]) {
    const t = th + ' ' + w + 'px';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }); await routeThree(ctx);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((tt) => { localStorage.setItem('vi-theme', tt); localStorage.setItem('vi_declined_demo', 'true'); }, th);
    await p.goto(vi.FILE_URL + '?bypass=websummit'); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => { showTab('assets'); alState.otherAssets = [{ id: 11, name: 'Guitar', value: 1200 }, { id: 12, name: 'Watch', value: 3000, image: 'data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 10 10%22><rect width=%2210%22 height=%2210%22 fill=%22%23446%22/></svg>' }];
      alState.liabilities = [{ id: 13, name: 'Honda Civic Type R', value: 25000, runningCost: 150, depRate: 12 }, { id: 14, name: 'Sofa', value: 900 }]; renderAlTab(); });
    const read = (sub, sel) => p.evaluate(([s, ss]) => {
      showSubtab('assets', s, document.querySelector('.subtab-btn[onclick*="' + s + '"]')); renderAlTab();
      const R = (e) => { const x = e.getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, b: x.bottom, w: x.width, h: x.height }; };
      const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && parseFloat(getComputedStyle(e).opacity) > .5;
      return [...document.querySelectorAll(ss + ' .wi-tile')].map((tile) => {
        const area = tile.querySelector('.wi-img-area'), ar = R(area), ex = tile.querySelector('.inv-exp'), del = tile.querySelector('.wi-del'), tools = [...tile.querySelectorAll('.wi-tools .wi-tool')];
        const nm = tile.querySelector('.wi-name'), val = tile.querySelector('.wi-val'), cap = tile.querySelector('.iso-cap');
        return {
          name: nm ? nm.textContent : '', nmFs: nm ? getComputedStyle(nm).fontSize : '', nmFf: nm ? getComputedStyle(nm).fontFamily : '', val: val ? val.textContent : '',
          tools: tools.map((x) => ({ vis: vis(x), h: Math.round(R(x).h), w: Math.round(R(x).w), below: R(x).t >= ar.b - 1 })), toolIds: tools.map((x) => (x.getAttribute('onclick') || '').replace(/\(.*/, '') || 'upload'),
          ex: ex ? { r: R(ex), ic: ex.querySelector('use').getAttribute('href'), br: getComputedStyle(ex).borderRadius, inArea: area.contains(ex) } : null, ar,
          del: del ? { r: R(del), inTile: tile.contains(del), txt: del.textContent.trim() } : null, tile: R(tile),
          capVis: cap ? vis(cap) : false, removeWord: /\bRemove\b/.test([...tile.querySelectorAll('button')].filter((x) => !x.classList.contains('wi-del')).map((x) => x.textContent).join(' ')),
          bottomBtns: [...tile.querySelectorAll('.data-item-del')].length,
          areaTxt: area.innerText.trim(), run: /running costs/.test(tile.innerText)
        };
      });
    }, [sub, sel]);
    const wi = await read('other', '#other-assets-list'), li = await read('liabilities', '#liabilities-list');
    for (const [kind, tiles] of [['Wealth inventory', wi], ['Liabilities', li]]) {
      ok(tiles.length === 2, t + ' ' + kind + ': two tiles to look at');
      ok(tiles.every((x) => x.tools.length === 4 && x.tools.every((y) => y.vis && y.below && y.h >= 44 && y.w >= 44)), t + ' ' + kind + ': photo, search, icon and 3D tools are on every tile from the start, under the viewport, each 44 x 44 or more');
      ok(tiles.every((x) => x.ex && x.ex.inArea && x.ex.ic === '#vi-fullscreen' && x.ex.br === '50%' && x.ex.r.w >= 40 && Math.abs(x.ex.r.r - x.ar.r) <= 12 && Math.abs(x.ex.r.b - x.ar.b) <= 12), t + ' ' + kind + ': the expand button is the House Builder icon, round, 40 px or more, bottom right of the viewport');
      ok(tiles.every((x) => x.del && x.del.inTile && Math.abs(x.del.r.r - x.tile.r) <= 12 && x.del.r.t - x.tile.t <= 12 && x.bottomBtns === 0 && !x.removeWord), t + ' ' + kind + ': the red X is top right, no "Remove" button at the bottom');
      ok(tiles.every((x) => !x.capVis && !/[£\d]/.test(x.areaTxt) && !x.areaTxt.toUpperCase().includes(x.name.toUpperCase().slice(0, 4))), t + ' ' + kind + ': no name label and no price inside the viewport');
      ok(tiles.every((x) => x.name && /^£/.test(x.val)), t + ' ' + kind + ': the name and the price are on the tile (' + tiles.map((x) => x.name + ' ' + x.val).join(', ') + ')');
    }
    ok(wi[0].nmFs === li[0].nmFs && wi[0].nmFf === li[0].nmFf, t + ': the item title is the same size and face on both (' + wi[0].nmFs + ' vs ' + li[0].nmFs + ')');
    ok(li[0].run && !wi[0].run, t + ': running costs only on Liabilities');
    ok(Math.abs(wi[0].ar.h - li[0].ar.h) < 2 && Math.abs(wi[0].tools.length - li[0].tools.length) === 0, t + ': the viewports are the same size (' + Math.round(wi[0].ar.h) + ' vs ' + Math.round(li[0].ar.h) + ' px)');
    // the expand button opens something for every tile
    const exp = await p.evaluate(() => { const out = []; for (const sel of ['#liabilities-list', '#other-assets-list']) { showSubtab('assets', sel.includes('liab') ? 'liabilities' : 'other', document.querySelector('.subtab-btn[onclick*="' + (sel.includes('liab') ? 'liabilities' : 'other') + '"]')); const bts = [...document.querySelectorAll(sel + ' .inv-exp')]; bts.forEach((x) => { x.click(); out.push(!!document.getElementById('inv-modal') || !!document.getElementById('i3d-modal')); try { invCloseViewer(); } catch (e) {} try { i3dClose(); } catch (e) {} }); } return out; });
    ok(exp.length === 4 && exp.every(Boolean), t + ': every expand button opens a viewer (' + exp.join(',') + ')');
    // the Bitcoin B: smaller, tilted
    const bt = await p.evaluate(() => { const g = document.querySelector('#vi-crypto g[transform]'); return g ? g.getAttribute('transform') : ''; });
    ok(/rotate\(14/.test(bt) && /scale\(\.7/.test(bt), t + ': the Bitcoin B is smaller and tilted like the real logo (' + bt + ')');
    // the three level pills fit on the row at every width: nothing cut off (coordinator, 1 Dec 2026: "Delete th" at 390)
    const lv = await p.evaluate(async () => { showTab('house'); await new Promise((r) => setTimeout(r, 1500)); const row = document.getElementById('hb-levels'); if (!row) return null; const rr = row.getBoundingClientRect();
      return { n: row.querySelectorAll('.hb-lv').length, rowSW: row.scrollWidth - row.clientWidth, pills: [...row.querySelectorAll('.hb-lv')].map((b) => { const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, clip: b.scrollWidth > b.clientWidth + 1, txt: b.textContent.trim(), fs: parseFloat(getComputedStyle(b).fontSize) }; }), vw: innerWidth, sideways: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(lv && lv.n === 3 && lv.rowSW <= 1 && lv.pills.every((x) => x.l >= -0.5 && x.r <= lv.vw + 0.5 && !x.clip && x.fs >= 10.5) && !lv.sideways, t + ': the three Level pills fit on the row, none cut off (' + (lv ? lv.pills.map((x) => Math.round(x.l) + '-' + Math.round(x.r)).join(' ') : '') + ')');
    ok(errs.length === 0, t + ': no page errors ' + errs.slice(0, 2).join(' '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
