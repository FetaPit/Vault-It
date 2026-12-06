// v0.96 round 2, Budget tab (owner, 30 Nov night, items 43 and 44):
//  43 the per-line "Category" control lists every option with its icon (a button and a listbox; a native option cannot), keyboard friendly
//  44 the new-spending text box has the category icon beside it, following the typed name or the picked chip
// Run: node tests/test_v096r2_budget_icons.js
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = (a) => {
  localStorage.setItem('vi-theme', a.theme); localStorage.setItem('vi_view', 'advanced'); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ id: 1, name: 'Salary', amount: 2400, cat: 'salary' }], expenses: [{ id: 3, name: 'Rent', amount: 700, type: 'ce', cat: 'rent' }, { id: 4, name: 'Tesco', amount: 200, type: 've' }], snapshots: [] }));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, theme] of [[390, 'light'], [1100, 'dark']]) {
    const t = w + 'px ' + theme + ': ';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', colorScheme: theme === 'light' ? 'light' : 'dark' }); await routeThree(ctx);
    const p = await ctx.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => errs.push(t + e.message));
    await p.addInitScript(`(${seed.toString()})(${JSON.stringify({ theme })})`);
    await p.goto(INDEX); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#tester-welcome{display:none!important}' });
    await p.evaluate(() => { showTab('budget'); CF_GROUP_ORDER.forEach(g => { if (bdIsFolded(g)) bdFold(g); }); }); await p.waitForTimeout(1200);
    const rent = () => p.locator('.bd-tile[data-g="ce"] .bd-catbtn').first();
    // 43: open the list on the Rent line (committed essential)
    const btn = rent();
    await btn.scrollIntoViewIfNeeded(); await btn.click(); await p.waitForTimeout(250);
    const o = await p.evaluate(() => { const l = document.querySelector('.bd-catlist'), opts = l ? [...l.querySelectorAll('[role=option]')] : [], r = e => e.getBoundingClientRect();
      return { open: !!l, n: opts.length, want: bdCats('exp').length, icons: opts.every(x => x.querySelector('svg')), h: opts[0] && Math.round(r(opts[0]).height), btnIc: !!document.querySelector('.bd-tile[data-g="ce"] .bd-catbtn').querySelector('svg'),
        maxH: l && Math.round(r(l).height), vh: innerHeight, sel: opts.filter(x => x.getAttribute('aria-selected') === 'true').length, scrollX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; });
    ok(o.open && o.n === o.want && o.icons && o.btnIc, t + 'the Category list shows an icon on every option and on the button (' + o.n + ' of ' + o.want + ')');
    ok(o.h === (w <= 600 ? 44 : 40) && o.maxH <= Math.min(o.vh * .5, 320) + 2 && o.sel === 1, t + 'option rows ' + (w <= 600 ? 44 : 40) + ' px, the list scrolls inside (' + o.h + ', list ' + o.maxH + ' px), one selected');
    ok(!o.scrollX, t + 'no sideways scroll with the list open');
    const target = await p.evaluate(() => { const k = bdCats('exp').find(c => c.k !== bdCatOf('exp', bdItem('exp', 3))); return { k: k.k, ic: k.ic }; });
    await p.locator('.bd-catlist [role=option]').filter({ hasText: (await p.evaluate(k => bdFind('exp', k).n, target.k)) }).first().click(); await p.waitForTimeout(250);
    const a = await p.evaluate(() => ({ cat: bdItem('exp', 3).cat, ic: bdIconKey('exp', bdItem('exp', 3)), closed: !document.querySelector('.bd-catlist') }));
    ok(a.cat === target.k && a.ic === target.ic && a.closed, t + 'picking an option sets the category and its icon on the row, and closes (' + a.cat + ')');
    // keyboard: Arrow opens, Arrow moves, Enter picks, Escape closes
    await rent().focus(); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150);
    const k1 = await p.evaluate(() => !!document.querySelector('.bd-catlist') && document.activeElement === document.querySelector('.bd-catlist'));
    await p.keyboard.press('Home'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    const k2 = await p.evaluate(() => ({ cat: bdItem('exp', 3).cat, first: bdCats('exp')[1].k, closed: !document.querySelector('.bd-catlist') }));
    ok(k1 && k2.cat === k2.first && k2.closed, t + 'keyboard: arrow opens, Home and arrow move, Enter picks (' + k2.cat + ')');
    await rent().focus(); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !document.querySelector('.bd-catlist')), t + 'Escape closes the list');
    // 44: the icon beside the new line's text box
    const n1 = await p.evaluate(() => { const nm = document.getElementById('cf-exp-name'); nm.focus(); nm.value = 'Netflix'; nm.dispatchEvent(new Event('input', { bubbles: true })); return null; });
    await p.waitForTimeout(500);
    const i1 = await p.evaluate(() => { const s = document.getElementById('bd-name-ic'); return { ic: s && s.getAttribute('data-ic'), want: bdFind('exp', bdGuess('exp', 'Netflix')).ic, svg: !!(s && s.querySelector('svg')), w: s && Math.round(s.getBoundingClientRect().width) }; });
    ok(i1.svg && i1.ic === i1.want && i1.w === 36, t + 'typing "Netflix" shows its category icon beside the box (' + i1.ic + ')');
    await p.evaluate(() => { const k = bdCats('exp').find(c => c.k !== bdGuess('exp', 'Netflix') && c.ic !== bdFind('exp', bdGuess('exp', 'Netflix')).ic); bdPick('exp', k.k); window.__pick = k.ic; }); await p.waitForTimeout(300);
    const i2 = await p.evaluate(() => ({ ic: document.getElementById('bd-name-ic').getAttribute('data-ic'), want: window.__pick }));
    ok(i2.ic === i2.want, t + 'picking a chip changes the icon (' + i2.ic + ')');
    await ctx.close();
  }
  ok(!errs.length, 'no page errors (' + errs.slice(0, 2).join(' | ') + ')');
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e); process.exit(1); });
