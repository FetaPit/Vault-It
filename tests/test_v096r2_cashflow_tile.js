// v0.96 round 2, Overview Cash flow tile (owner, 30 Nov night, items 34 to 38; owner 1 Dec: a removal applies at every width and in both themes,
// so nothing here is guarded by width):
//  34 no "Income ... spending is £0 more than income" line under the viewport (a tap on a block still reads it)
//  35 no In / Spend / Surplus / Save rate line at the top of the tile
//  36 "Plan every pound in your Budget" stays
//  37 the Open budget button is in the Budget tab's blue (and, from 1 Dec, the Forecast button's size)
//  38 the category chips under the viewport carry a small 3D block swatch in the group colour
// Run: node tests/test_v096r2_cashflow_tile.js
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = (a) => {
  localStorage.setItem('vi-theme', a.theme); localStorage.setItem('vi_view', 'advanced'); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ id: 1, name: 'Salary', amount: 2400, cat: 'salary' }], expenses: [{ id: 3, name: 'Rent', amount: 2400, type: 'ce' }], snapshots: [] }));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, theme] of [[390, 'light'], [820, 'dark'], [1100, 'light'], [390, 'dark']]) {
    const t = w + 'px ' + theme + ': ';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', colorScheme: theme === 'light' ? 'light' : 'dark' }); await routeThree(ctx);
    const p = await ctx.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => errs.push(t + e.message));
    await p.addInitScript(`(${seed.toString()})(${JSON.stringify({ theme })})`);
    await p.goto(INDEX); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#tester-welcome{display:none!important}' });
    await p.evaluate(() => { showTab('overview'); }); await p.waitForTimeout(1200);
    for (const over of [0, 150]) {   // spending equal to income, then £150 over it: the line is gone either way
      await p.evaluate(o => { ovState.expenses = [{ id: 3, name: 'Rent', amount: 2400 + o, type: 'ce' }]; try { saveState(); } catch (e) {} try { drawCashflowDiagram(); } catch (e) {} renderCashflow(); try { bd3d.dashEngine && 0; } catch (e) {} }, over); await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const card = document.getElementById('ov-cf-card'), read = document.getElementById('cf3d-read'), rect = e => e.getBoundingClientRect();
        const probe = v => { const i = document.createElement('i'); i.style.color = v; document.body.appendChild(i); const c = getComputedStyle(i).color; i.remove(); return c; };
        const btn = card.querySelector('.cf-open-btn'), chips = [...document.querySelectorAll('#cf-legend > span')];
        return { summary: !!document.getElementById('cf-summary'), txt: card.innerText, readTxt: read.textContent, readShown: getComputedStyle(read).display !== 'none' && rect(read).height > 2,
          btnTxt: btn && btn.textContent.trim(), btnCol: btn && getComputedStyle(btn).color, btnBorder: btn && getComputedStyle(btn.closest('.nw3d-seg')).borderTopColor, fcH: (document.getElementById('nw3d-fc') ? Math.round(rect(document.getElementById('nw3d-fc')).height) : null), blue: probe('var(--blue)'), btnH: btn && Math.round(rect(btn).height),
          rows: new Set(chips.map(c => Math.round(c.getBoundingClientRect().top))).size, chips: chips.length, sw: chips.map(c => { const poly = c.querySelector('svg.cf-sw polygon'); return poly ? getComputedStyle(poly).fill : ''; }), want: chips.map(c => probe(c.style.getPropertyValue('--sw'))),
          scrollX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
      });
      ok(!r.summary && !/Surplus:|Save rate:|Spend:/.test(r.txt), t + '(' + over + ' over) no In / Spend / Surplus / Save rate line');
      ok(r.readTxt === '' && !r.readShown && !/more than income|Income £/.test(r.txt), t + '(' + over + ' over) no "Income ... spending is more than income" line under the viewport (' + JSON.stringify(r.readTxt) + ')');
      if (over) continue;
      ok(/Plan every pound in your\s*Budget/.test(r.txt), t + 'the "Plan every pound in your Budget" line stays');
      ok(r.btnTxt === 'Open budget' && r.btnCol === r.blue && r.btnBorder === r.blue, t + 'Open budget is in the Budget tab\'s blue (' + r.btnCol + ' vs ' + r.blue + ')');
      ok(r.fcH === null || r.btnH === r.fcH, t + 'the Open budget button is the Forecast button\'s size (owner, 1 Dec 2026: batch A item 9) (' + r.btnH + ' vs ' + r.fcH + ' px)');
      ok(r.chips === 6 && r.sw.every((s, i) => s === r.want[i]), t + 'each of the six chips has a block swatch in its group colour (' + r.sw.join(' ') + ')');
      if (w <= 600) ok(r.rows === 3, t + 'the six category pills sit in three rows on a phone (' + r.rows + ')');
      ok(!r.scrollX, t + 'no sideways scroll');
    }
    await ctx.close();
  }
  ok(!errs.length, 'no page errors (' + errs.slice(0, 2).join(' | ') + ')');
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e); process.exit(1); });
