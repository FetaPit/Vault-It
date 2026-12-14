// Promise view on Overview (v0.99, owner go 13 Dec 2026): behind viFlag('pv'), default OFF.
// Run: node tests/test_promise_view.js
require('./lib/vi');
const { chromium } = require('playwright');
const APP = (process.env.VI_APP || require('./lib/vi').FILE_URL) + '?bypass=websummit';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch();
  for (const [flag, w] of [[null, 1100], ['1', 1100], ['1', 390]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' }); await ctx.route(/^https?:\/\/(?!(localhost|127\.0\.0\.1))/, r => r.abort());
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(f => { try { localStorage.setItem('vi_declined_demo', 'true'); if (f) localStorage.setItem('vi-flag-pv', f); } catch (e) {} }, flag);
    await p.goto(APP); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
    await p.evaluate(() => showTab('overview')); await p.waitForTimeout(600);
    const T = (flag ? 'on ' : 'off ') + w + ': ';
    if (flag) await p.evaluate(() => { ovState.income = [{ name: 'Pay', amount: 3000 }]; ovState.expenses = [{ name: 'Rent', amount: 1500 }]; journeyState.profile.creditHealth = 'good'; jrnySaveState(); ovPromiseRender(); });   // seeded: income and spending entered
    const r = await p.evaluate(() => { const vis = (s) => { const e = document.querySelector(s); return !!(e && e.offsetParent && getComputedStyle(e).visibility !== 'hidden'); };
      const t = (s) => (document.querySelector(s) || {}).textContent || '';
      return { flag: viFlag('pv'), pv: vis('#ov-promise'), kpis: vis('.ov-kpis'), chart: vis('.ov-chart-card'), road: vis('#fire-roadmap-card'),
        lbls: [...document.querySelectorAll('#ov-page .ov-kpis .ov-kpi-lbl')].map(e => e.textContent.trim()), subs: t('.ov-kpi-as .ov-kpi-sub'),
        date: t('#ov-pv-date'), est: t('#ov-pv-est'), next: t('#ov-pv-next'), nw: t('#ov-pv-nw'), kpiNw: t('#kpi-nw'),
        house: !!document.querySelector('#ov-promise svg.ov-pv-house'), fca: /Not regulated by the FCA\. Not financial advice\./.test(document.body.textContent),
        side: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; });
    if (!flag) {
      ok(r.flag === false && !r.pv && r.kpis && r.chart, T + 'default OFF: Overview unchanged');
      ok(r.lbls.includes('Total Assets') && /all holdings/.test(r.subs), T + 'labels unchanged with the flag off');
    } else {
      ok(r.flag && r.pv && r.house, T + 'promise block and house show');
      ok(/^Keys in hand: [A-Z][a-z]{2} \d{4}$/.test(r.date.trim()) && /Estimate/.test(r.est || r.date), T + 'date line with Estimate: ' + r.date.trim() + ' ' + r.est.trim());
      ok(r.next.trim().length > 5, T + 'one next step: ' + r.next.trim().slice(0, 50));
      ok(r.nw.trim() === r.kpiNw.trim() && r.nw.trim(), T + 'net worth figure matches the KPI tile');
      ok(!r.kpis && !r.chart && !r.road, T + 'KPI strip, graph and roadmap hidden until More');
      ok(['Assets', 'Debt', 'Liabilities'].every(x => r.lbls.includes(x)) && !/all holdings/.test(r.subs), T + 'KPI labels: ' + r.lbls.join(', '));
      ok(r.fca && !r.side, T + 'FCA line present, no sideways scroll');
      // no income entered: no date is shown (owner rule: never guess figures)
      const e = await p.evaluate(() => { const keep = window.jrnyIncome; window.jrnyIncome = () => 0; ovPromiseRender();
        const o = { d: document.getElementById('ov-pv-date').textContent, est: document.getElementById('ov-pv-est').hidden, sub: document.getElementById('ov-pv-sub').textContent };
        window.jrnyIncome = keep; ovPromiseRender(); return o; });
      ok(/^Add your income and spending/.test(e.d) && e.est && e.sub === '' && !/Keys in hand/.test(e.d), T + 'no income: asks for it, no date, no Estimate pill');
      // credit health unknown: jrnyMilestones gives no keys date, so the view asks for it rather than guess
      const c = await p.evaluate(() => { journeyState.profile.creditHealth = 'unknown'; jrnySaveState(); ovPromiseRender();
        const o = { d: document.getElementById('ov-pv-date').textContent, est: document.getElementById('ov-pv-est').hidden };
        journeyState.profile.creditHealth = 'good'; jrnySaveState(); ovPromiseRender(); return o; });
      ok(/^Add your credit health/.test(c.d) && c.est, T + 'credit unknown: asks for it, no date');
      // owning: an active mortgage with a balance is not "outright"; a cleared one is
      const o = await p.evaluate(() => { const g = () => document.getElementById('ov-pv-date').textContent; const J = journeyState, keep = [J.mortgageActive, J.mortgageBalance];
        J.mortgageActive = true; J.mortgageBalance = 150000; jrnySaveState(); ovPromiseRender(); const a = g();
        J.mortgageBalance = 0; jrnySaveState(); ovPromiseRender(); const b = g(); J.mortgageActive = keep[0]; J.mortgageBalance = keep[1]; jrnySaveState(); ovPromiseRender(); return { a, b }; });
      ok(!/Outright/.test(o.a) && /^You own it\. Outright\.$/.test(o.b), T + 'mortgage running is not outright (' + o.a + ' | ' + o.b + ')');
      await p.click('#ov-pv-more'); await p.waitForTimeout(300);
      const v = await p.evaluate(() => { const e = document.querySelector('.ov-kpis'); return !!e.offsetParent && document.getElementById('ov-pv-more').getAttribute('aria-expanded'); });
      ok(v === 'true', T + 'More reveals the rest');
      await p.click('#ov-pv-more'); await p.click('#ov-pv-working'); await p.waitForTimeout(300);
      ok(await p.evaluate(() => !!document.querySelector('.ov-kpis').offsetParent), T + 'Show working reveals the KPI strip');
    }
    ok(!errs.length, T + 'no page errors ' + errs.join('|'));
    await ctx.close();
  }
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
