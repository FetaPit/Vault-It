// v0.96 round 2, History contribution streak (owner, 30 Nov night, items 53 and 54):
//  53 one row per year on a phone (monthly: all twelve circles on one line; weekly: rows of 12)
//  54 the dots stay circles, joined by a line across consecutive contributing months, broken where a month is empty
// Run: node tests/test_v096r2_history_streak.js
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
const INDEX = require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = (a) => {
  localStorage.setItem('vi-theme', a.theme); localStorage.setItem('vi_view', 'advanced'); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com' }));
  localStorage.setItem('ht3', JSON.stringify({ saved: 8500, target: 240000, houseType: 'terraced', depositPct: 20, deposits: [], habitMode: 'monthly',
    habitLog: ['2026-01', '2026-02', '2026-03', '2026-05'].map(d => ({ date: d, amount: 50 })) }));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, theme] of [[390, 'light'], [390, 'dark'], [1100, 'dark']]) {
    const t = w + 'px ' + theme + ': ';
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', colorScheme: theme === 'light' ? 'light' : 'dark' }); await routeThree(ctx);
    const p = await ctx.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => errs.push(t + e.message));
    await p.addInitScript(`(${seed.toString()})(${JSON.stringify({ theme })})`);
    await p.goto(INDEX); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#tester-welcome{display:none!important}' });
    await p.evaluate(() => { showTab('house'); const s = document.getElementById('habit-year-sel'); if (s && [...s.options].some(o => o.value === '2026')) s.value = '2026'; state.habitMode = 'monthly'; renderHabitTracker(); });
    await p.waitForTimeout(600);
    const info = () => p.evaluate(() => {
      const years = [...document.querySelectorAll('#habit-circles .hc-year')], out = years.map(y => {
        const dots = [...y.querySelectorAll(':scope > div > div[title]')], tops = new Set(dots.map(d => Math.round(d.getBoundingClientRect().top)));
        const lines = [...y.querySelectorAll(':scope > .hc-line')];
        return { n: dots.length, rows: tops.size, radius: dots.every(d => getComputedStyle(d).borderTopLeftRadius === '50%' || parseFloat(getComputedStyle(d).borderTopLeftRadius) >= d.getBoundingClientRect().width / 2 - .5),
          on: lines.filter(l => l.classList.contains('on')).length, shown: lines.every(l => getComputedStyle(l).display !== 'none' && l.getBoundingClientRect().width > 0), onCol: (lines.find(l => l.classList.contains('on')) || {}).nodeType ? getComputedStyle(lines.find(l => l.classList.contains('on'))).backgroundColor : '' };
      });
      return { out, scrollX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, vis: !!years[0] };
    });
    const m = await info(), y0 = m.out[0];
    ok(m.vis && y0 && y0.n === 12 && y0.radius, t + 'twelve circles for the year, all round');
    ok(y0.on === 2, t + 'Jan, Feb, Mar, May gives two joining lines (Jan-Feb, Feb-Mar), none to or from May (' + y0.on + ')');
    if (w <= 600) {
      ok(m.out.every(y => y.rows === 1), t + 'one row per year on a phone (' + m.out.map(y => y.rows).join(',') + ')');
      ok(y0.shown && y0.onCol && y0.onCol !== 'rgba(0, 0, 0, 0)', t + 'the lines show on a phone, in the teal (' + y0.onCol + ')');
    }
    ok(!m.scrollX, t + 'no sideways scroll');
    if (w <= 600 && theme === 'dark') {
      await p.evaluate(() => { state.habitMode = 'weekly'; renderHabitTracker(); }); await p.waitForTimeout(400);
      const wk = await info();
      ok(wk.out.every(y => y.rows >= 4 && y.rows <= 5) && !wk.scrollX, t + 'weekly: a year takes rows of 12 (' + wk.out.map(y => y.n + ' circles in ' + y.rows + ' rows').join(', ') + '), no sideways scroll');
    }
    await ctx.close();
  }
  ok(!errs.length, 'no page errors (' + errs.slice(0, 2).join(' | ') + ')');
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e); process.exit(1); });
