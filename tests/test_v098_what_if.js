// v0.98 Pro: What if planner (owner, 30 Nov 2026, pick 6): "What if planner: debt faster vs save harder, effect on the estimated
// deposit date". Brief (docs/plans/2026-11-30-v097-pro-features.md): "Clear a debt faster or save harder and see how each choice moves
// your estimated deposit date." Build notes: "Reuses the payoff and deposit maths."
//
// Part 1 (node only, runs first): the pure calculation wifSimulate / wifCompare in src/app/house/what-if.js, loaded in a vm with the
// app's own debtOrder (src/app/debt/cards-3d.js) and hbMonthsTo (src/app/house/levels.js) read out of their source files.
// Part 2 (Playwright, the card on the House tab) is added with the UI.
//
// Conventions the golden figures use (same as the function's header):
//  - Debt interest: nominal monthly rate APR / 100 / 12 on the balance at the start of the month (as calcDebtInterestTotal).
//  - Each month every debt pays its minimum, capped at balance + interest. Avalanche order: highest rate first, ties smaller balance.
//  - The user's monthly outlay stays the same: monthly saving + every starting minimum (+ extra). Whatever a debt no longer needs
//    (a cleared debt's minimum from the next month, and the unused part of a final payment in the month it clears) goes to the deposit
//    in Today's plan and Save harder; in Clear debt faster it joins the extra on the next debt in order, then the deposit once all clear.
//  - No interest on savings (as hbMonthsTo). Deposit reached when saved >= gap - 0.005; a debt is clear when its balance <= 0.005.
//
// Golden figures, worked by hand (closed form b_n = (P - M/r) * (1+r)^n + M/r for a balance P paying M a month at monthly rate r):
//  1  No debts, gap £10,000, £500 a month, extra £100. Today 10000/500 = 20; Save harder ceil(10000/600) = 17 (16.67);
//     Clear debt faster: no debt to clear, so the extra goes to the deposit: 17. debtMonths 0, interest 0.
//  2  Card £1,000 at 24% APR (2% a month), minimum £50; gap £6,000, £500 a month, extra £100.
//     Minimum only: month 1 interest £20.00, pays £50, balance £970.00; month 2 interest £19.40, balance £939.40; ...
//       b_n = 2500 - 1500 * 1.02^n; b_25 = £39.0910; month 26 interest £0.7818, final payment £39.8728 (under £50: clears in month 26),
//       £10.1272 of that month's £50 is left over. Interest = 25 x 50 + 39.8728 - 1000 = £289.8728.
//     With £150 a month: b_n = 7500 - 6500 * 1.02^n; b_7 = £33.5432; month 8 interest £0.6709, final payment £34.2140, clears in month 8;
//       interest = 7 x 150 + 34.2140 - 1000 = £84.2140; £115.7860 of month 8's £150 is left over.
//     Today's plan: 12 x 500 = 6,000 reached in month 12 (the card is still open then). debtMonths 26, interest £289.8728.
//     Save harder: £600 a month, ceil(6000/600) = 10. Card as Today (26 months, £289.8728).
//     Clear debt faster: months 1 to 7 save £500 (3,500); month 8: 500 + 115.7860 = 4,115.7860; months 9 on: 500 + 50 + 100 = £650:
//       month 10 = 5,415.79, month 11 = 6,065.79: 11. debtMonths 8, interest £84.2140.
//  2b The same card, gap £20,000. Today: months 1 to 25 save 12,500; month 26: 500 + 10.1272 = 13,010.1272; then £550 a month:
//       month 38 = 19,610.13, month 39 = 20,160.13: 39 (hbMonthsTo alone, no rollover, says 40).
//     Save harder: 25 x 600 = 15,000; month 26: 600 + 10.1272 = 15,610.1272; then £650: month 32 = 19,510.13, month 33 = 20,160.13: 33.
//     Clear debt faster: 4,115.7860 at month 8, then £650: month 32 = 19,715.79, month 33 = 20,365.79: 33.
//     Reconciliation: both rows pay the same total each month, so at month 33 the pots differ by exactly the interest saved:
//       20,365.7860 - 20,160.1272 = 205.6588 = 289.8728 - 84.2140.
//  3  Payment below interest: £10,000 at 30% APR (interest £250.00 in month 1), minimum £100 (balance rises to £10,150 after month 1).
//     Gap £6,000, £500 a month. Today: debtMonths null, interest null, stuck ["Big loan"]; the deposit is still reached on the £500:
//       12 months. Save harder, extra £200: ceil(6000/700) = 9 (8.57), debt still stuck.
//     Clear debt faster, extra £200: £300 a month, b_n = 12000 - 2000 * 1.025^n, clears when 1.025^n >= 6: n = 72.56, so month 73;
//       b_72 = £165.5439, final payment £169.6825; interest = 72 x 300 + 169.6825 - 10000 = £11,769.6825. Deposit on the £500: 12.
//  4a Zero rate: £600 at 0%, minimum £100; gap £1,000, £100 a month. Today: the debt clears in month 6 (600 / 100), from month 7 the
//       deposit gets £200: 600 at month 6, 800, 1,000 at month 8: 8 (hbMonthsTo alone says 10). Interest 0.
//     Extra £50, Clear debt faster: £150 a month clears it in month 4 exactly; deposit 400 at month 4, then £250: 650, 900, 1,150: 7.
//     Extra £50, Save harder: £150 a month for 6 months (900), month 7: 150 + 100 = 250 -> 1,150: 7. Zero interest, so the same date.
//  4b Two debts with rollover: Loan £2,000 at 6% APR (0.5% a month), minimum £100, listed first; Card £1,000 at 24%, minimum £50.
//     Avalanche order: Card (24%) then Loan. Gap £15,000, £500 a month, extra £100.
//     Today: Loan alone at £100: L_n = 20000 - 18000 * 1.005^n, clears when 1.005^n >= 10/9: n = 21.12, month 22; L_21 = £12.4390,
//       final £12.5012, interest £112.5012, left over £87.4988. Card as case 2: month 26, £289.8728, left over £10.1272.
//       debtMonths 26, interest £402.3740. Deposit: 21 x 500 = 10,500; month 22: 500 + 87.4988 = 11,087.4988; months 23 to 25 £600:
//       12,887.4988; month 26: 500 + 100 + 10.1272 = 13,497.6260; then £650: 14,147.63, 14,797.63, 15,447.63 at month 29: 29.
//     Save harder: same debts; 21 x 600 = 12,600; month 22: 600 + 87.4988 = 13,287.4988; then £700: 13,987.50, 14,687.50,
//       15,387.50 at month 25: 25.
//     Clear debt faster: Card gets £150 and clears in month 8 (case 2), its unused £115.7860 joins the Loan that month:
//       L_7 = 20000 - 18000 * 1.005^7 = £1,360.4709; month 8: + £6.8024 interest - 100 - 115.7860 = £1,151.4872;
//       months 9 on £250 (100 + 50 + 100): L = 50000 - (50000 - 1151.4872) * 1.005^k, clears at k = 4.67, so month 13;
//       L_12 = £167.1652, final £168.0011, left over £81.9989 to the deposit in month 13.
//       Interest: 12 months x £250 + 168.0011 - 3,000 principal = £168.0011. debtMonths 13.
//       Deposit: 12 x 500 = 6,000; month 13: 500 + 81.9989 = 6,581.9989; then £750: month 24 = 14,831.9989, month 25 = 15,581.9989: 25.
//     order (payoff order with the month each clears): Card 8, Loan 13.
//  4c Tie break (equal rate -> smaller balance first): Big £1,000 at 0% minimum £50 (listed first), Small £400 at 0% minimum £20,
//     extra £180, gap 0. Small gets 20 + 180: 200 left after month 1, clears in month 2. Big: 900 after month 2, then 50 + 200 a month:
//     650, 400, 150, cleared in month 6 (£100 of the £250 left over). depMonths 0 (gap 0), debtMonths 6, order Small 2, Big 6.
//  4d Edges: gap <= 0 -> depMonths 0; £0 a month and no debts -> null (as hbMonthsTo); extra 'abc', NaN or negative -> 0;
//     payment exactly equal to interest (£1,000 at 12%, minimum £10) never clears -> null, stuck; gap NaN -> depMonths null
//     (no figure rather than a wrong one); minPay wins over min; balances of 0, '' or 'abc' are skipped; string inputs parse.
//  Cap: 600 months (50 years). £30,000 at £50 a month is month 600 exactly; £30,001 needs 601 -> null (hbMonthsTo has no cap: 601).
// Run: node tests/test_v098_what_if.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const near = (a, b, e) => typeof a === 'number' && Math.abs(a - b) <= (e || 0.0001);
const J = (x) => JSON.stringify(x);

// ── Part 1: the pure calculation ──
function loadLogic() {
  const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const order = src('src/app/debt/cards-3d.js').match(/function debtOrder\(debts,method\)\{[\s\S]*?\n\}/);
  const months = src('src/app/house/levels.js').match(/function hbMonthsTo\(rem,monthly\)\{.*\}/);
  ok(!!order && !!months, 'debtOrder and hbMonthsTo read out of the app sources');
  const ctx = {}; vm.createContext(ctx);
  if (order) vm.runInContext(order[0], ctx);
  if (months) vm.runInContext(months[0], ctx);
  const f = path.join(ROOT, 'src/app/house/what-if.js');
  if (!fs.existsSync(f)) { ok(false, 'src/app/house/what-if.js exists'); return null; }
  vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);
  ok(typeof ctx.wifSimulate === 'function' && typeof ctx.wifCompare === 'function', 'wifSimulate and wifCompare defined');
  return typeof ctx.wifSimulate === 'function' ? ctx : null;
}

function logic() {
  const C = loadLogic(); if (!C) return;
  const S = C.wifSimulate, X = C.wifCompare, H = C.hbMonthsTo;
  const card = () => ({ id: 1, name: 'Card', balance: 1000, rate: 24, minPay: 50 });

  // 1 no debts
  let r = X(10000, 500, [], 100);
  ok(r.base.depMonths === 20 && r.save.depMonths === 17 && r.debt.depMonths === 17, '1: no debts, base 20, save 17, debt 17 (' + J([r.base.depMonths, r.save.depMonths, r.debt.depMonths]) + ')');
  ok(r.base.debtMonths === 0 && r.base.interest === 0 && r.debt.debtMonths === 0 && r.base.stuck.length === 0, '1: debtMonths 0, interest 0, nothing stuck');

  // 2 one card, gap 6,000
  r = X(6000, 500, [card()], 100);
  ok(r.base.depMonths === 12 && r.base.debtMonths === 26 && near(r.base.interest, 289.8728), '2: base deposit 12, card clears month 26, interest £289.8728 (' + J(r.base) + ')');
  ok(r.save.depMonths === 10 && r.save.debtMonths === 26 && near(r.save.interest, 289.8728), '2: save deposit 10, card as base (' + J(r.save) + ')');
  ok(r.debt.depMonths === 11 && r.debt.debtMonths === 8 && near(r.debt.interest, 84.2140), '2: debt deposit 11, card clears month 8, interest £84.2140 (' + J(r.debt) + ')');

  // 2b same card, gap 20,000: rollover moves Today's date
  r = X(20000, 500, [card()], 100);
  ok(r.base.depMonths === 39 && H(20000, 500) === 40, '2b: base 39 with the freed £50 (hbMonthsTo alone 40) (' + r.base.depMonths + ')');
  ok(r.save.depMonths === 33 && r.debt.depMonths === 33, '2b: save 33, debt 33 (' + J([r.save.depMonths, r.debt.depMonths]) + ')');
  ok(near(r.save.interest - r.debt.interest, 205.6588), '2b: interest saved by clearing faster £205.6588 (the pot difference at month 33)');

  // 3 payment below interest
  const big = () => ({ id: 2, name: 'Big loan', balance: 10000, rate: 30, min: 100 });
  r = X(6000, 500, [big()], 200);
  ok(r.base.debtMonths === null && r.base.interest === null && J(r.base.stuck) === J(['Big loan']), '3: base never clears: debtMonths null, interest null, stuck Big loan (' + J(r.base) + ')');
  ok(r.base.depMonths === 12, '3: base deposit still 12 on the £500');
  ok(r.save.depMonths === 9 && r.save.debtMonths === null && J(r.save.stuck) === J(['Big loan']), '3: save deposit 9, debt still stuck');
  ok(r.debt.depMonths === 12 && r.debt.debtMonths === 73 && near(r.debt.interest, 11769.6825) && r.debt.stuck.length === 0, '3: debt mode £300 a month clears in month 73, interest £11,769.6825, deposit 12 (' + J(r.debt) + ')');
  ok(r.base.debtMonths !== 600 && r.save.debtMonths !== 600, '3: never reports the 600 month cap as a date');

  // 4a zero rate
  const zero = () => ({ id: 3, name: 'Zero', balance: 600, rate: 0, minPay: 100 });
  r = X(1000, 100, [zero()], 50);
  ok(r.base.depMonths === 8 && r.base.debtMonths === 6 && r.base.interest === 0, '4a: zero rate base: debt 6, deposit 8, interest 0 (' + J(r.base) + ')');
  ok(r.debt.depMonths === 7 && r.debt.debtMonths === 4 && r.debt.interest === 0, '4a: debt mode: debt 4, deposit 7 (' + J(r.debt) + ')');
  ok(r.save.depMonths === 7 && r.save.debtMonths === 6, '4a: save: deposit 7, debt 6 (' + J(r.save) + ')');

  // 4b two debts, avalanche rollover
  const two = () => [{ id: 4, name: 'Loan', balance: 2000, rate: 6, minPay: 100 }, card()];
  r = X(15000, 500, two(), 100);
  ok(r.base.depMonths === 29 && r.base.debtMonths === 26 && near(r.base.interest, 402.3740), '4b: base deposit 29, debts 26, interest £402.3740 (' + J(r.base) + ')');
  ok(r.save.depMonths === 25 && r.save.debtMonths === 26, '4b: save deposit 25, debts 26 (' + J([r.save.depMonths, r.save.debtMonths]) + ')');
  ok(r.debt.depMonths === 25 && r.debt.debtMonths === 13 && near(r.debt.interest, 168.0011), '4b: debt deposit 25, debts 13, interest £168.0011 (' + J(r.debt) + ')');
  ok(r.debt.order && J(r.debt.order.map((o) => [o.name, o.month])) === J([['Card', 8], ['Loan', 13]]), '4b: avalanche order Card (24%) cleared month 8, then Loan month 13 (' + J(r.debt.order) + ')');

  // 4c tie break and gap 0
  const tie = [{ id: 5, name: 'Big', balance: 1000, rate: 0, minPay: 50 }, { id: 6, name: 'Small', balance: 400, rate: 0, minPay: 20 }];
  let t = S(0, 300, tie, 180, 'debt');
  ok(t.depMonths === 0 && t.debtMonths === 6 && t.interest === 0, '4c: gap 0 -> depMonths 0; debts still worked out: 6 (' + J(t) + ')');
  ok(t.order && J(t.order.map((o) => [o.name, o.month])) === J([['Small', 2], ['Big', 6]]), '4c: equal rate, smaller balance first: Small 2, Big 6 (' + J(t.order) + ')');
  ok(S(-50, 500, [], 0, 'base').depMonths === 0, '4d: gap below zero -> 0');

  // 4d edges
  ok(S(5000, 0, [], 0, 'base').depMonths === null && H(5000, 0) === null, '4d: £0 a month and no debts -> null, as hbMonthsTo');
  ok(S(5000, 0, [], 100, 'save').depMonths === 50, '4d: £0 a month, save £100 extra -> 50');
  for (const bad of ['abc', NaN, -100, '', null, undefined, Infinity]) {
    const a = S(6000, 500, [card()], bad, 'debt'), b = S(6000, 500, [card()], 0, 'base');
    ok(J(a) === J(b), '4d: extra ' + String(bad) + ' counts as 0 (' + J([a.depMonths, a.debtMonths]) + ')');
  }
  ok(J(S(6000, 500, [card()], 100, 'base')) === J(S(6000, 500, [card()], 0, 'base')), '4d: base ignores the extra');
  ok(J(S(6000, 500, [card()], 100, 'nonsense')) === J(S(6000, 500, [card()], 0, 'base')), '4d: unknown mode behaves as base');
  t = S(3000, 500, [{ id: 7, name: 'Flat', balance: 1000, rate: 12, minPay: 10 }], 0, 'base');
  ok(t.debtMonths === null && t.interest === null && J(t.stuck) === J(['Flat']) && t.depMonths === 6, '4d: payment equal to interest (£10 on £1,000 at 12%) never clears; deposit 6 (' + J(t) + ')');
  ok(t.order && t.order[0].month === null, '4d: a stuck debt has no clear month in order');
  ok(S(NaN, 500, [], 0, 'base').depMonths === null && S('abc', 500, [], 0, 'base').depMonths === null, '4d: gap NaN -> null (no figure)');
  t = S(6000, '500', [{ id: 1, name: 'Card', balance: '1000', rate: '24', minPay: '50' }], '100', 'debt');
  ok(t.depMonths === 11 && t.debtMonths === 8 && near(t.interest, 84.2140), '4d: string inputs parse (same as case 2 debt)');
  t = S(6000, 500, [{ id: 1, name: 'Card', balance: 1000, rate: 24, minPay: 50, min: 30 }], 0, 'base');
  ok(t.debtMonths === 26, '4d: minPay wins over min');
  t = S(6000, 500, [{ id: 1, name: 'Card', balance: 1000, rate: 24, min: 50 }], 0, 'base');
  ok(t.debtMonths === 26, '4d: min used when minPay is missing');
  t = S(6000, 500, [{ id: 8, name: 'Paid', balance: 0, rate: 20, minPay: 30 }, { id: 9, name: 'Blank', balance: '', minPay: 30 }, { id: 10, name: 'Junk', balance: 'abc' }], 0, 'base');
  ok(t.depMonths === 12 && t.debtMonths === 0 && t.interest === 0 && t.stuck.length === 0, '4d: zero, empty and junk balances skipped (their minimums are not counted)');
  ok(S(6000, 500, null, 100, 'save').depMonths === 10, '4d: debts null -> no debts');
  const inp = [card()]; S(6000, 500, inp, 100, 'debt');
  ok(inp[0].balance === 1000 && Object.keys(inp[0]).length === 5, '4d: the input debts are not changed');

  // no debts: base equals hbMonthsTo exactly, save equals hbMonthsTo(gap, monthly + extra), on a grid of pence gaps and savings in
  // pounds, then in pence. hbMonthsTo has no cap; past 600 months (50 years) this planner says null, so the grid compares with that.
  const Hc = (g, mm) => { const v = H(g, mm); return v !== null && v > 600 ? null : v; };
  let seed = 7, bad = 0, n = 0, capped = 0; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 800; i++) {
    const gap = Math.round(rnd() * 6000000) / 100, e = Math.floor(rnd() * 300);
    const m = i < 400 ? 1 + Math.floor(rnd() * 2000) : Math.round(1 + rnd() * 200000) / 100;
    if (H(gap, m) > 600) capped++;
    n++; if (S(gap, m, [], e, 'base').depMonths !== Hc(gap, m) || S(gap, m, [], e, 'save').depMonths !== Hc(gap, m + e)) { bad++; if (bad < 4) console.log('  mismatch', gap, m, e); }
  }
  ok(bad === 0, 'no debts: base = hbMonthsTo(gap, monthly) and save = hbMonthsTo(gap, monthly + extra) on ' + n + ' cases, ' + capped + ' of them past 600 months (' + bad + ' differ)');
  ok(S(30001, 50, [], 0, 'base').depMonths === null && H(30001, 50) === 601 && S(30000, 50, [], 0, 'base').depMonths === 600, 'cap: 600 months (50 years) is the last month shown; 601 months -> null');
  // the inline order (used only if debtOrder is not defined) gives the same answers as the app's debtOrder
  const bare = {}; vm.createContext(bare); vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/app/house/what-if.js'), 'utf8'), bare);
  const mix = [{ id: 11, name: 'A', balance: 900, rate: 18, minPay: 40 }, { id: 12, name: 'B', balance: 300, rate: 18, minPay: 25 }, { id: 13, name: 'C', balance: 2500, rate: 29.9, min: 75 }].concat(two(), tie);
  ok(typeof bare.debtOrder === 'undefined' && J(bare.wifCompare(9000, 400, mix, 150)) === J(X(9000, 400, mix, 150)), 'fallback order without debtOrder matches debtOrder (avalanche, ties smaller balance)');
  ok(S(10000, 500, [], 0, 'base').depMonths === H(10000, 500) && S(64000, 1000, [], 0, 'base').depMonths === 64, 'no debts: exact multiples land on the month (10,000 / 500 = 20; 64,000 / 1,000 = 64)');
}

(async () => {
  logic();
  // ── Part 2: the card on the House tab (Playwright) ──
  const { chromium } = require('playwright'); const routeThree = require('./three_route');
  const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
  const SEED = (o) => {
    localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1');
    localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
    localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', logins: 3 }));
    if (localStorage.getItem('g098w')) return; localStorage.setItem('g098w', '1');
    // case 2 of Part 1: target £30,000 at 20% = £6,000 deposit, nothing saved, £500 a month; one card £1,000 at 24%, minimum £50
    localStorage.setItem('ht3', JSON.stringify(Object.assign({ saved: 0, target: 30000, monthly: 500, houseType: 'flat', depositPct: 20,
      prices: { terraced: 200000, semi: 320000, detached: 500000, mansion: 1500000, flat: 30000, apartment: 300000 }, deposits: [] }, (o && o.ht) || {})));
    if (!(o && o.noDebt)) localStorage.setItem('pos_debt1', JSON.stringify({ debts: [{ id: 1, name: 'Card', type: 'credit', balance: 1000, rate: 24, min: 50, original: 1000 }] }));
  };
  const HIDE = '#welcome-overlay,#login-overlay,#pro-offer-modal,#sync-banner,#trial-banner,#tester-welcome{display:none!important}';
  const ROWS = {
    vaulter: { is_pioneer: true, plan: 'monthly', tier: 'vaulter', billing: 'month', pro_kept: false },
    pioneer: { is_pioneer: true, plan: 'yearly', tier: 'pioneer', billing: 'year', pro_kept: false },
    lifetime: { is_pioneer: true, is_founder: true, plan: 'founder', tier: 'founder', billing: 'once', pro_kept: false },
  };
  const b = await chromium.launch();
  const open = async (w, o) => {
    const mob = w < 700, ctx = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: mob, hasTouch: mob });
    await routeThree(ctx); await ctx.route(/open\.er-api\.com|google\.com\/s2/, r => r.abort());
    const p = await ctx.newPage(); p._errs = []; p.on('pageerror', e => p._errs.push(e.message));
    await p.addInitScript(SEED, o || null); await p.goto(APP); await p.waitForTimeout(1500); await p.addStyleTag({ content: HIDE });
    await p.evaluate(() => { showTab('house'); }); await p.waitForTimeout(600); return p;
  };
  const apply = (p, row) => p.evaluate((r) => { viPaidApply(Object.assign({ is_pioneer: false, is_founder: false, plan: null, is_beta: false }, r)); try { updateUI(); } catch (e) {} return true; }, row);
  const card = (p) => p.evaluate(() => {
    const shown = (e) => !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none';
    const c = document.getElementById('hb-wif'), body = document.getElementById('hb-wif-body'), gate = document.getElementById('hb-wif-gate'), inp = document.getElementById('hb-wif-extra');
    const row = (k) => { const r = document.querySelector('#hb-wif-body [data-wif="' + k + '"]'); return r ? r.innerText.replace(/\s+/g, ' ') : ''; };
    return { card: shown(c), body: shown(body), gate: shown(gate), input: shown(inp), txt: body ? body.innerText.replace(/\s+/g, ' ') : '', gateTxt: gate ? gate.innerText : '', base: row('base'), debt: row('debt'), save: row('save'),
      cardTxt: c ? c.innerText.replace(/\s+/g, ' ') : '', debts: JSON.stringify(debtState.debts), ht: localStorage.getItem('ht3') };
  });
  const when = (n) => { const d = new Date(), t = new Date(d.getFullYear(), d.getMonth() + n, 1); return t.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }); };

  let p = await open(1100);
  ok(await p.evaluate(() => typeof hbRenderWif === 'function' && !!document.getElementById('hb-wif')), 'the What if card and hbRenderWif are in the app');
  await apply(p, ROWS.pioneer); await p.waitForTimeout(300);
  await p.fill('#hb-wif-extra', '100'); await p.waitForTimeout(200);
  let C = await card(p);
  ok(C.card && C.body && !C.gate && C.input, 'Pioneer: the card shows its body and the extra input, no gate');
  ok(/Clear a debt faster or save harder and see how each choice moves your estimated deposit date\./.test(C.cardTxt), 'the brief’s line is on the card');
  ok(C.base.includes(when(12)) && C.base.includes('Debt free by ' + when(26)) && C.base.includes('£290'), 'Today’s plan: deposit ' + when(12) + ', debt free ' + when(26) + ', interest £290 (case 2: 12 months, 26 months, £289.87) [' + C.base + ']');
  ok(C.debt.includes(when(11)) && C.debt.includes('1 month sooner') && C.debt.includes('Debt free by ' + when(8)) && C.debt.includes('£84'), 'Clear debt faster: ' + when(11) + ', 1 month sooner, debt free ' + when(8) + ', interest £84 [' + C.debt + ']');
  ok(C.save.includes(when(10)) && C.save.includes('2 months sooner'), 'Save harder: ' + when(10) + ', 2 months sooner [' + C.save + ']');
  ok(/saving harder reaches your deposit 1 month sooner\./.test(C.txt) && /Clearing debt faster pays £206 less interest than saving harder\./.test(C.txt), 'the comparison line states both facts (1 month; £289.87 - £84.21 = £205.66 less interest)');
  ok(/An estimate, not a promise\./.test(C.txt) && /When a debt is paid off, its payment goes to your deposit\. In Clear debt faster, it goes to the next debt first, and to your deposit once all debts are clear\./.test(C.txt) && /No interest on your savings is counted\./.test(C.txt), 'the assumptions are shown next to the result');
  ok(/Not regulated by the FCA\. Not financial advice\./.test(C.txt), 'FCA line visible');
  ok(!/\bshould\b|recommend|best option/i.test(C.cardTxt) && !/—/.test(C.cardTxt), 'no recommendation wording and no em dash');
  const before = C.ht + C.debts; await p.fill('#hb-wif-extra', '250'); await p.waitForTimeout(200); C = await card(p);
  ok(C.ht + C.debts === before && await p.evaluate(() => !Object.keys(localStorage).some(k => /wif/i.test(k))), 'trying an amount saves nothing: house, debts and storage unchanged');
  await p.fill('#hb-wif-extra', ''); await p.waitForTimeout(200); C = await card(p);
  ok(C.debt.includes('Same as today') && C.save.includes('Same as today'), 'an empty or junk amount counts as £0: both rows match today');
  // Lifetime sees the card; Vaulter sees the gate and no figures
  await apply(p, ROWS.lifetime); await p.waitForTimeout(200); C = await card(p);
  ok(C.card && C.body && !C.gate, 'Lifetime: the card');
  await apply(p, ROWS.vaulter); await p.waitForTimeout(200); C = await card(p);
  ok(C.card && C.gate && !C.body && !C.input && /Part of Pioneer\./.test(C.gateTxt) && !/£/.test(C.cardTxt), 'Vaulter: "Part of Pioneer." gate, no input and no figures');
  // Level 2 (bought): hidden
  await apply(p, ROWS.pioneer); await p.evaluate(() => { state.houseMode = 'purchased'; updateUI(); }); await p.waitForTimeout(200); C = await card(p);
  ok(!C.card, 'Level 2: the card is hidden');
  ok(p._errs.length === 0, 'no page errors (' + p._errs.join(' | ') + ')');
  await p.context().close();
  // no debts: Today's plan is the House Builder's own date; phone width does not scroll sideways
  p = await open(390, { noDebt: true }); await apply(p, ROWS.pioneer); await p.waitForTimeout(300); C = await card(p);
  const hb = await p.evaluate(() => hbMonthsTo(depositTarget() - state.saved, state.monthly));
  ok(hb === 12 && C.base.includes(when(12)) && C.base.includes('No debts listed') && C.debt.includes('No debts, so the extra goes to your deposit'), 'no debts: Today’s plan = the House Builder’s date (' + hb + ' months)');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), '390 px: no sideways scroll');
  ok(p._errs.length === 0, 'no page errors at 390 (' + p._errs.join(' | ') + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'all ok');
  process.exit(fails ? 1 : 0);
})();
