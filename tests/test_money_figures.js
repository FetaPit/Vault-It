// Figure fixes (owner, 31 Dec 2026, "Yes fix"): minimum-payments comparison, keys date debts and LISA, month-end dates, stamp duty.
require('./lib/vi');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.clock.setFixedTime(new Date('2027-01-31T12:00:00'));
  await page.addInitScript(() => { localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: 4e12 })); });
  await page.goto(require('./lib/vi').FILE_URL); await page.waitForTimeout(1500);
  const R = await page.evaluate(() => {
    const card = { id: 1, name: 'Card', balance: 1000, rate: 24, min: 50 }, loan = { id: 2, name: 'Loan', balance: 2000, rate: 6, min: 100 };
    const out = {};
    out.one = calcDebtInterestTotal([card], 'min');
    out.min2 = calcDebtInterestTotal([loan, card], 'min');
    out.av2 = calcDebtInterestTotal([loan, card], 'avalanche');
    out.never = calcDebtInterestTotal([{ id: 3, name: 'Big', balance: 10000, rate: 30, min: 100 }], 'min');
    debtState.debts = [{ id: 3, name: 'Big', balance: 10000, rate: 30, min: 100 }]; showTab('debt'); updateDebtInterestPanel();
    out.neverTxt = document.getElementById('debt-interest-panel').textContent;
    ovState.income = [{ name: 'Pay', amount: 2000 }]; ovState.expenses = [{ name: 'Bills', amount: 1500 }];
    journeyState.stageOverride = null; journeyState.mortgageActive = false;
    alState.cashAccounts = [{ name: 'Savings', type: 'Savings', balance: 1000 }];
    debtState.debts = [{ id: 1, name: 'Card', type: 'credit', balance: 1000, rate: 24, min: 50 }];
    out.dm = jrnyDebtFreeMonths(); out.dp = jrnyDepositMonths();
    debtState.debts.push({ id: 9, name: 'SLC', type: 'student', balance: 30000, rate: 7, min: 0 });
    out.dmStudent = jrnyDebtFreeMonths();
    alState.cashAccounts.push({ name: 'LISA', type: 'LISA', balance: 0 });
    out.dpLisa = jrnyDepositMonths();
    debtState.debts = []; const k = jrnyKeysDate(), n = new Date();
    out.keys = (k.getFullYear() - n.getFullYear()) * 12 + k.getMonth() - n.getMonth();
    out.want = jrnyDepositMonths() + 3;
    window.jrnyDepositMonths = () => 10; const k2 = jrnyKeysDate(); out.leap = (k2.getFullYear() - n.getFullYear()) * 12 + k2.getMonth() - n.getMonth();
    out.sdlt = typeof jrnyStampDuty === 'function' ? [jrnyStampDuty(300000), jrnyStampDuty(400000), jrnyStampDuty(600000)] : [];
    return out;
  });
  // by hand: £1,000 at 2% a month paying £50 clears in month 26 with £289.87 interest (also test_v098_what_if case 2)
  ok(R.one.months === 26 && Math.abs(R.one.interest - 289.87) < 0.02, 'one card on minimums: 26 months, £289.87 (' + R.one.months + ', ' + R.one.interest + ')');
  // loan alone: 2000 at 0.5% paying 100 = 22 months; nothing from the cleared card may speed it up
  ok(R.min2.months === 26, 'two debts, minimums only: last clears in month 26 (' + R.min2.months + ')');
  ok(R.av2.months < R.min2.months && R.av2.interest < R.min2.interest, 'rolling freed money on is quicker and cheaper (' + R.av2.months + ' v ' + R.min2.months + ')');
  ok(R.never.months === null && R.never.interest === null, 'a debt that never clears has no month count');
  ok(/not cleared/i.test(R.neverTxt) && !/600|50\.0 years/.test(R.neverTxt), 'the panel says it is not cleared');
  ok(R.dmStudent === R.dm, 'keys date pay-off ignores a student loan (' + R.dm + ', ' + R.dmStudent + ')');
  ok(R.dpLisa === R.dp, 'no estimated Lifetime ISA bonus in the deposit months (' + R.dp + ', ' + R.dpLisa + ')');
  ok(R.keys === R.want, 'keys date from 31 January is ' + R.want + ' months on (' + R.keys + ')');
  ok(R.leap === 13, 'keys date 13 months from 31 January lands in February, not March (' + R.leap + ')');
  ok(R.sdlt[0] === 0 && R.sdlt[1] === 5000 && R.sdlt[2] === 20000, 'first-time buyer stamp duty: £0, £5,000, £20,000 (' + R.sdlt + ')');
  // the help assistant must not pair the cards-and-loans months with the total of every debt (QC, 31 Dec 2026)
  const ask = async (debts, q) => {
    await page.evaluate(d => { debtState.debts = d; viHelpOpen('ask'); document.getElementById('vh-q').value = ''; }, debts);
    const n = await page.locator('.vh-msg.bot').count(); await page.evaluate(q => { document.getElementById('vh-q').value = q; viHelpAsk(); }, q);
    await page.waitForFunction(n => document.querySelectorAll('.vh-msg.bot').length > n, n, { timeout: 15000 }); await page.waitForTimeout(900);
    return page.locator('.vh-msg.bot').last().innerText();
  };
  const card = { id: 1, name: 'Card', type: 'credit', balance: 1000, rate: 24, min: 50 }, slc = { id: 9, name: 'SLC', type: 'student', balance: 30000, rate: 7, min: 0 };
  const a1 = await ask([card, slc], 'When will I be debt free?');
  ok(/£1,?000|£1\.0k/.test(a1) && !/£31/.test(a1) && /not counted/.test(a1), 'debt-free answer gives the cards and loans total (' + a1 + ')');
  const a2 = await ask([card, slc], 'How much do I owe?');
  ok(/£31/.test(a2) && /on cards and loans is cleared/.test(a2), 'owe answer ties the months to cards and loans (' + a2 + ')');
  const a3 = await ask([slc], 'When will I be debt free?');
  ok(/no cards or loans/.test(a3) && !/Done/.test(a3), 'student loan only: nothing to clear, never "Done" (' + a3 + ')');
  ok(!errs.length, 'no page errors ' + errs.join('|'));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
