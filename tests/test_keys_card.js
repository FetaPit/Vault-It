// Road to your keys card on House builder (v0.99; owner, 13 Dec 2026: "Keys Date shown as three milestones (deposit ready,
// mortgage ready, keys)", placed "Card in House builder"). Checks the three steps, the honest copy, that credit unknown gives no
// keys date, that the inputs save additively into pos_journey (old fields kept), the buying window moves the keys date, and no
// sideways scroll at 390 and 1100 px. The dates themselves are checked by tests/test_keys_milestones.js.
// Run: node tests/test_keys_card.js
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = () => {
  localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tour_done', 'done'); localStorage.setItem('vi_tester_note', '1');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'Tess Tester', email: 't@t.com', logins: 3 }));
  localStorage.setItem('pos_ov1', JSON.stringify({ income: [{ id: 1, name: 'Salary', amount: 3000, cat: 'salary' }], expenses: [{ id: 3, name: 'Rent', amount: 2000, type: 'ce' }] }));
  localStorage.setItem('ht3', JSON.stringify({ saved: 5000, target: 250000, depositPct: 10, houseType: 'terraced', deposits: [{ amount: 5000, date: '01/10/2026' }], prices: { terraced: 250000 } }));
  // an older save: none of the v0.99 fields
  localStorage.setItem('pos_journey', JSON.stringify({ profile: { monthlyTakeHome: 2400, mortgageTermYears: 30, interestRateEst: 5, depositTargetPct: 15, creditHealth: 'unknown', efMonths: 3 }, onboarded: true, rentMonthly: 900 }));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const w of [390, 1100]) {
    const T = w + 'px: ';
    const mob = w < 700, ctx = await b.newContext({ viewport: { width: w, height: mob ? 844 : 900 }, isMobile: mob, hasTouch: mob });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(T + e.message));
    await p.addInitScript(seed); await p.goto(APP); await p.waitForTimeout(1600);
    await p.addStyleTag({ content: '#login-overlay,#sync-banner,#trial-banner,#pro-offer-modal{display:none!important}' });
    await p.evaluate(() => showTab('house')); await p.waitForTimeout(600);
    const card = () => p.evaluate(() => { const c = document.getElementById('hb-keys'); const li = [...c.querySelectorAll('.hbk-step')];
      return { shown: !!c && !c.hidden && c.offsetHeight > 0, n: li.length, steps: li.map((x) => x.innerText.replace(/\s+/g, ' ')),
        dates: li.map((x) => x.querySelector('.hbk-date').textContent), text: c.innerText.replace(/\s+/g, ' '), borrow: document.getElementById('hbk-borrow').textContent }; });
    let c = await card();
    ok(c.shown && c.n === 3, T + 'card shows three steps');
    ok(/^Deposit ready/.test(c.steps[0]) && /^Mortgage ready/.test(c.steps[1]) && /^Keys \(estimate\)/.test(c.steps[2]), T + 'steps in order: deposit ready, mortgage ready, keys');
    ok(/^[A-Z][a-z]{2} \d{4}$|^Now$/.test(c.dates[0]) && /£27,100: deposit £25,000 \+ stamp duty £0 \+ fees £2,100/.test(c.steps[0]), T + 'deposit ready is dated and shows deposit + stamp duty + fees: ' + c.steps[0].slice(0, 90));
    ok(c.dates[1] === '' && /Set your credit health/.test(c.steps[1]) && c.dates[2] === '' && /Needs mortgage ready first/.test(c.steps[2]), T + 'credit unknown: no mortgage-ready or keys date, and it says why');
    ok(/Estimate from what you entered\. Not a mortgage offer; lenders decide\./.test(c.text) && /Not regulated by the FCA\. Not financial advice\./.test(c.text), T + 'estimate line and FCA line shown');
    ok(/4\.5 x take-home x 12/.test(c.borrow), T + 'no gross pay: borrowing says it is take-home based');
    ok(!/—/.test(c.text), T + 'no em dashes');
    ok(await p.evaluate(() => document.getElementById('hbk-in').open), T + 'details open while a date is missing');
    await p.selectOption('#hbk-credit', 'good');
    await p.fill('#hbk-gross', '55000'); await p.press('#hbk-gross', 'Tab'); await p.waitForTimeout(200);
    c = await card();
    ok(/^[A-Z][a-z]{2} \d{4}$|^Now$/.test(c.dates[1]) && /^[A-Z][a-z]{2} \d{4}$/.test(c.dates[2]), T + 'credit good and gross pay: mortgage ready and keys dated (' + c.dates.join(' / ') + ')');
    ok(/£247,500 \(4\.5 x gross yearly pay\)/.test(c.borrow), T + 'borrowing = 4.5 x gross yearly pay: ' + c.borrow);
    const k3 = c.dates[2];
    await p.fill('#hbk-window', '6'); await p.press('#hbk-window', 'Tab'); await p.waitForTimeout(200);
    c = await card();
    const mo = (s) => { const [m, y] = s.split(' '); return +y * 12 + 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m) / 3; };
    ok(mo(c.dates[2]) - mo(k3) === 3 && /6 month buying window \(an assumption\)/.test(c.steps[2]), T + 'buying window 3 to 6 months moves keys 3 months later');
    const j = await p.evaluate(() => JSON.parse(localStorage.getItem('pos_journey')));
    ok(j.profile.depositTargetPct === 15 && j.profile.monthlyTakeHome === 2400 && j.profile.mortgageTermYears === 30 && j.rentMonthly === 900 && j.onboarded === true, T + 'old saved fields kept');
    ok(j.profile.grossAnnualIncome === 55000 && j.profile.creditHealth === 'good' && j.profile.buyingWindowMonths === 6 && !('region' in j.profile) && !('firstTimeBuyer' in j.profile), T + 'only the fields set are saved, added to the old ones');
    await p.fill('#hbk-window', '99'); await p.press('#hbk-window', 'Tab'); await p.waitForTimeout(200);
    ok((await p.evaluate(() => JSON.parse(localStorage.getItem('pos_journey')).profile.buyingWindowMonths)) === 6 && (await p.inputValue('#hbk-window')) === '6', T + 'an out-of-range window is refused and the field restored');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), T + 'no sideways scroll');
    await ctx.close();
  }
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED');
})();
