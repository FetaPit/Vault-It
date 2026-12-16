// Emergency fund starter + free debt help (owner, 3 Dec 2026): "Build it in plus guidance on how to build an emergency fund.
// How can we visualise this and in what tab". Chose: Wealth Roadmap step, fixed £1,000 starter, £1k first then debt;
// free debt help box on the Debt Tracker: "Yes, add it".
//  1. £1,000 starter (from surplus after minimum payments) -> debt (minimums only meanwhile) -> deposit. Since v0.99 (owner, 13 Dec 2026:
//     "Keys Date shown as three milestones") the keys date is a milestone: deposit ready starts saving after the starter fund and debt,
//     keys = later of mortgage ready and deposit ready + the buying window, and there is no keys date while credit health is unknown.
//  2. with £1,000+ cash the starter adds no time
//  3. the Wealth Roadmap £1k step names the emergency fund, gives a date and how to build it
//  4. the Debt Tracker shows a Free debt help box naming StepChange, National Debtline and MoneyHelper
//  5. phone 390: no sideways scroll; no page errors
require('./lib/vi');
const { chromium } = require('playwright');
const routeThree = require('./three_route');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = (o) => `(function(){if(localStorage.getItem('ht3'))return;localStorage.setItem('vi_declined_demo','true');localStorage.setItem('vi_session',JSON.stringify({email:'t@t.com',expiry:Date.now()+1e10}));localStorage.setItem('vi_user',JSON.stringify({name:'T',email:'t@t.com',pro:true}));localStorage.setItem('vi_pioneer','true');localStorage.setItem('ht3',${JSON.stringify(JSON.stringify(o))});})();`;
// Sam: take-home £2,300, spending £1,850, card £6,874 at 24.9% (min £172), loan £10,000 at 9.9% (£212), £600 saved
const sam = (cash) => `(function(){
  ovState.income=[{name:'Pay',amount:2300}]; ovState.expenses=[{name:'Bills',amount:1850}];
  debtState.debts=[{name:'Card',balance:6874,rate:24.9,min:172,original:6874},{name:'Loan',balance:10000,rate:9.9,min:212,original:10000}];
  alState.cashAccounts=[{name:'Savings',type:'Savings',balance:${cash}}];
  journeyState.stageOverride=null; journeyState.mortgageActive=false;
})()`;
const months = (d) => { const n = new Date(); return (d.getFullYear() - n.getFullYear()) * 12 + d.getMonth() - n.getMonth(); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const w of [1100, 390]) {
    const phone = w < 700;
    const ctx = await b.newContext({ viewport: { width: w, height: phone ? 844 : 900 }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone }); await routeThree(ctx);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(w + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) errs.push('console: ' + m.text()); });
    await p.addInitScript(seed({ saved: 0, target: 200000, houseType: 'terraced', deposits: [], prices: { terraced: 200000 } }));
    await p.goto(require('./lib/vi').FILE_URL); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal,#tester-welcome{display:none!important}' });
    await p.evaluate(() => { try { localStorage.setItem('vi_view', 'advanced'); } catch (e) {} });

    if (!phone) {
      // 1. Sam, £600 saved: gap £400 at £66 a month after minimums = 7 months, then debt, then deposit
      await p.evaluate(sam(600));
      const ms = () => { const M = jrnyMilestones(), surplus = jrnySurplus(), start = jrnySaveStartMonths();
        return { em: jrnyEFMonths(), dm: jrnyDebtFreeMonths(), start: start, dep: M.deposit.months, depWant: start + Math.ceil(Math.max(0, jrnyCashTarget() - jrnyHouseSaved()) / surplus),
          keysUnknown: jrnyKeysDate() === null, ready: (function () { var P = journeyState.profile, c = P.creditHealth, g = P.grossAnnualIncome; P.creditHealth = 'good'; P.grossAnnualIncome = 60000;
            var R = jrnyMilestones(); P.creditHealth = c; P.grossAnnualIncome = g; return { mr: R.mortgage.months, dr: R.deposit.months, keys: R.keys.months, win: R.keys.window }; })() }; };
      const a = await p.evaluate(ms);
      ok(a.em === 7, 'starter fund: £400 gap at £66 a month after minimum payments takes 7 months (' + a.em + ')');
      ok(a.dm > 57, 'debt-free date counts the months on minimums while the fund builds (' + a.dm + ' > 57)');
      ok(a.start === Math.max(a.em, a.dm) && a.dep === a.depWant, 'deposit ready: saving starts after the starter fund and debt (' + a.dep + ' = ' + a.start + ' + months to the cash target)');
      ok(a.keysUnknown, 'credit health unknown: no keys date (v0.99 milestones)');
      ok(a.ready.mr >= Math.max(a.em, a.dm) && a.ready.keys === Math.max(a.ready.mr, a.ready.dr) + a.ready.win && a.ready.win === 3,
        'credit good: keys = later of mortgage ready (' + a.ready.mr + ') and deposit ready (' + a.ready.dr + ') + 3 month window (' + a.ready.keys + ')');
      // 2. £1,000 already saved: the fund adds nothing
      await p.evaluate(sam(1000));
      const c = await p.evaluate(ms);
      ok(c.em === 0 && c.dm === 57, 'with £1,000 saved: no fund months, debt-free in 57 as before (' + c.em + ', ' + c.dm + ')');
      ok(c.start === 57 && c.dep === c.depWant, 'with £1,000 saved: deposit saving starts when debt clears (' + c.dep + ' = 57 + months to the cash target)');

      // 3. Wealth Roadmap £1k step
      await p.evaluate(sam(600));
      await p.evaluate(() => { showTab('achievements'); }); await p.waitForTimeout(600);
      const st = await p.evaluate(() => { const S = renderFIREroadmap._stages || []; const i = S.findIndex(s => s.key === 'buf1k'); if (i < 0) return null;
        fireShowDetail(i); const d = document.getElementById('fire-detail-panel'); return { name: S[i].name, txt: d ? d.textContent : '' }; });
      ok(st && /emergency fund/i.test(st.name), 'roadmap step is named as the emergency fund (' + (st && st.name) + ')');
      ok(st && /of £1,000/.test(st.txt), 'roadmap step shows progress towards £1,000');
      ok(st && /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w* 20\d\d/.test(st.txt), 'roadmap step gives an estimated date');
      ok(st && /easy.access/i.test(st.txt) && /essential/i.test(st.txt) && /top it (back )?up/i.test(st.txt) && /separate/i.test(st.txt), 'roadmap step explains how to build it (easy access, essentials, top up, separate)');
      ok(st && !/—/.test(st.txt), 'no em dashes in the step');
    }

    // 4. Debt Tracker help box
    await p.evaluate(() => showTab('debt')); await p.waitForTimeout(500);
    const box = await p.evaluate(() => { const e = document.getElementById('debt-help-box'); if (!e) return null; const r = e.getBoundingClientRect(); return { txt: e.textContent, vis: r.height > 0 && r.width > 0, links: e.querySelectorAll('a[href^="http"]').length }; });
    ok(box && box.vis, w + ': Free debt help box shows on the Debt Tracker');
    ok(box && /Free debt help/i.test(box.txt) && /StepChange/.test(box.txt) && /National Debtline/.test(box.txt) && /MoneyHelper/.test(box.txt), w + ': box names StepChange, National Debtline and MoneyHelper');
    ok(box && box.links === 0 && !/—/.test(box.txt), w + ': box adds no outside links and no em dashes');
    const sx = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(sx <= 1, w + ': no sideways scroll (' + sx + ')');
    await ctx.close();
  }
  ok(!errs.length, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})();
