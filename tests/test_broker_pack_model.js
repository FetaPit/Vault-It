// Broker pack model (Pro): the pure money sums behind the pack, src/app/profile/broker-pack-model.js, loaded in an empty vm
// (no DOM, no storage) with the app's own hbReadyCheck and HB_RATE_BANDS. Node only.
//
// Golden case A, worked by hand (today = 27 Dec 2026):
//   Income £2,000, spending £1,500, saving £250 a month. Left after spending 2,000 - 1,500 = £500 (25% of income); unassigned 500 - 250 = £250.
//   Debts: £1,200 (minimum £40), £3,000 (minimum £160), one cleared (£0, minimum £99, not counted).
//     Payments 40 + 160 = £200; 200 / 2,000 = 10.0%. Total debt £4,200; 4,200 / (2,000 x 12) = 17.5%.
//   House £250,000 at 10% = £25,000 target, £7,500 saved: £17,500 to go, 30%. LTV now 97.0%, at the target 90.0%.
//   Deposits: 300 (Jul), 200 + 100 (Sep), 400 (Dec); 30 Jun is outside the six months. 1,000 / 6 = 166.666..., down to £166.66.
//     17,500 / 166.66 = 105.004, so 106 months: December 2026 + 8 years 10 months = October 2035.
//   Score: deposit 30 x 30% = 9; payments 10% = 16; left 25% = 15; cash £4,000 (under 3 x 1,500 = 4,500, over 1,000) = 5;
//     3 of 6 months = round(7.5) = 8; figures filled in 4 + 3 + 3 = 10. Total 63.
// Rounding: debt shares up to 1 dp; progress down to a whole %; the average down to the penny; months up. Nothing reads better than it is.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
let fails = 0, n = 0;
const ok = (c, m, x) => { n++; if (!c) { fails++; console.log('FAIL', m, x === undefined ? '' : JSON.stringify(x)); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m, { got: a, want: b });

let ctx = {};
try {
  const src = read('src/app/profile/broker-pack-model.js');
  vm.createContext(ctx); vm.runInContext(src, ctx);
  eq(Object.keys(ctx).filter(k => !/^(bpm|BPM)/.test(k)), [], 'only bpm/BPM names are defined');
  ok(!/\b(document|window|localStorage|fetch|XMLHttpRequest)\b/.test(src.replace(/\/\/.*$/gm, '')), 'no DOM, storage or network');
  const man = JSON.parse(read('src/app/manifest.json')), files = JSON.stringify(man).match(/"file":"[^"]+"/g);
  eq(files.indexOf('"file":"profile/broker-pack.js"') - files.indexOf('"file":"profile/broker-pack-model.js"'), 1, 'the model sits right before broker-pack.js in the build');
} catch (e) { ok(false, 'model loads: ' + e.message); console.log('FAILURES', fails); process.exit(1); }
const { bpmFigures, bpmScore, bpmGaps } = ctx;

// the app's real loan to value check
const bands = read('src/app/house/mortgage.js').match(/HB_RATE_BANDS\s*=\s*(\[\[[\s\S]*?\]\])/);
const rsrc = read('src/app/house/mortgage-ready.js'), rctx = {}; vm.createContext(rctx);
vm.runInContext('var HB_RATE_BANDS=' + bands[1] + ',HB_RATE_SOURCE="";' + rsrc.slice(rsrc.indexOf('function hbReadyBand'), rsrc.indexOf('function hbReadyPct')), rctx);
const ready = f => rctx.hbReadyCheck(f.price, f.saved, f.pct);
const TODAY = new Date(2026, 11, 27);
const A = o => { const f = Object.assign({ totalIn: 2000, spendOut: 1500, totalSave: 250, cash: 4000, price: 250000, pct: 10, saved: 7500, today: TODAY,
  debts: [{ balance: 1200, rate: 24, min: 40, type: 'credit' }, { balance: 3000, rate: 6, min: 160, type: 'loan' }, { balance: 0, rate: 0, min: 99, type: 'loan' }],
  deposits: [{ amount: 5000, date: '30/06/2026' }, { amount: 300, date: '05/07/2026' }, { amount: 200, date: '10/09/2026' }, { amount: 100, date: '11/09/2026' }, { amount: 400, date: '01/12/2026' }] }, o); f.ready = ready(f); return f; };
const run = f => { const fig = bpmFigures(f), score = bpmScore(f, fig); return { fig, score, gaps: bpmGaps(f, fig, score) }; };
const pts = r => Object.fromEntries(r.score.parts.map(p => [p.key, p.pts]));

// ---- golden A
{
  const f = A(), before = JSON.stringify(f), r = run(f), g = r.fig;
  eq(JSON.stringify(f), before, 'inputs are not written to');
  eq([g.debtPayments, g.totalDebt, g.payShare, g.debtToIncome, g.surplus, g.unassigned], [200, 4200, 10, 17.5, 500, 250], 'A income, spending, debts');
  eq([g.goal, g.gap, g.progress, g.ltvNow, g.ltvGoal], [25000, 17500, 30, 97, 90], 'A deposit');
  eq(g.history, [['2026-07', 'July 2026', 300], ['2026-08', 'August 2026', 0], ['2026-09', 'September 2026', 300], ['2026-10', 'October 2026', 0], ['2026-11', 'November 2026', 0], ['2026-12', 'December 2026', 400]].map(x => ({ key: x[0], label: x[1], total: x[2] })), 'A history');
  eq([g.monthsSaved, g.avgSaved, g.monthsToGoal, g.goalMonthLabel], [3, 166.66, 106, 'October 2035'], 'A forecast');
  eq(pts(r), { deposit: 9, payments: 16, left: 15, cash: 5, history: 8, filled: 10 }, 'A points');
  eq(r.score.score, 63, 'A score');
  eq(r.score.parts.map(p => p.sec), ['deposit', 'debts', 'spending', 'deposit', 'deposit', 'income'], 'sections');
  eq(r.score.parts.reduce((a, p) => a + p.max, 0), 100, 'maximums sum to 100');
  eq(r.gaps.map(x => x.lost), [21, 7, 5, 4], 'A gaps, most points lost first');
  eq(r.gaps[0], { key: 'deposit', sec: 'deposit', text: 'Deposit saved is £7,500 of a £25,000 target: £17,500 to go.', lost: 21 }, 'A deposit gap wording');
  ok(/cash and savings held/i.test(r.score.parts[3].why) && /£4,000/.test(r.score.parts[3].why), 'cash wording', r.score.parts[3].why);
  ok(/£500 to go/.test(r.gaps[2].text), 'cash gap 4,500 - 4,000 = £500', r.gaps[2]);
}
// ---- everything met: 100 and no gaps
{
  const r = run(A({ saved: 25000, debts: [], cash: 4500, deposits: ['07', '08', '09', '10', '11', '12'].map(m => ({ amount: 100, date: '01/' + m + '/2026' })) }));
  eq([r.score.score, r.gaps.length, r.fig.gap, r.fig.progress, r.fig.monthsToGoal], [100, 0, 0, 100, 0], 'all met');
  eq([r.fig.payShare, r.fig.debtToIncome], [0, 0], 'no debts: 0%');
  eq(run(A({ saved: 40000 })).fig.progress, 100, 'progress stops at 100');
}
// ---- nothing entered never reads as good news
{
  eq(pts(run(A({ spendOut: 0 }))).left, 0, 'no spending entered: no points for money left');
  const d = run(A({ debts: [{ balance: 900, min: 0 }] }));
  eq([pts(d).payments, d.gaps.some(g => g.key === 'payments')], [0, true], 'a debt with no monthly payment entered: no points, and a gap says so');
  eq(pts(run(A({ debts: [] }))).payments, 20, 'no debts: full points');
}
// ---- no cash account entered is not the same as holding £0
{
  const r = run(A({ cash: 0, cashEntered: false })), c = r.score.parts.find(p => p.key === 'cash'), g = r.gaps.find(x => x.key === 'cash');
  eq([c.pts, /^No cash or savings accounts are entered in Assets/.test(c.why), /£0|to go/.test(c.why + g.text)], [0, true, false], 'cash not entered: said so, no £0, no shortfall');
}
// ---- boundaries and rounding, the safe way round
{
  const share = min => { const r = run(A({ debts: [{ balance: 5000, min }] })); return [r.fig.payShare, pts(r).payments]; };
  eq([0, 200, 200.01, 400, 400.01, 600, 600.01].map(share), [[0, 0], [10, 16], [10.1, 10], [20, 10], [20.1, 5], [30, 5], [30.1, 0]], 'debt payment steps, rounded up');
  const left = s => pts(run(A({ spendOut: s }))).left;
  eq([1600, 1600.01, 1800, 1800.01, 1999.99, 2000, 2500].map(left), [15, 10, 10, 5, 5, 0, 0], 'left after spending steps');
  const cash = (c, s) => pts(run(A({ cash: c, spendOut: s }))).cash;
  eq([cash(4500, 1500), cash(4499.99, 1500), cash(1000, 1500), cash(999.99, 1500), cash(600, 200), cash(9000, 0), cash(0, 0)], [10, 5, 5, 0, 10, 5, 0], 'cash steps');
  const near = run(A({ saved: 24999.99 }));
  eq([near.fig.progress, near.fig.gap, pts(near).deposit, near.fig.monthsToGoal], [99, 0.01, 29, 1], 'a penny short is not 100%');
  ok(/£0\.01 to go/.test(near.gaps.map(x => x.text).join(' ')), 'a penny short does not read £0 to go');
  const fl = run(A({ totalIn: 0.3, spendOut: 0.1, totalSave: 0.2, saved: 0.1 + 0.2 }));
  eq([fl.fig.surplus, fl.fig.unassigned], [0.2, 0], 'float safe');
  const months = k => pts(run(A({ deposits: ['12', '11', '10', '09', '08', '07'].slice(0, k).map(m => ({ amount: 1, date: '02/' + m + '/2026' })) }))).history;
  eq([0, 1, 2, 3, 4, 5, 6].map(months), [0, 3, 5, 8, 10, 13, 15], 'saving months points');
}
// ---- dates: year change, withdrawals, bad rows
{
  const jan = run(A({ today: new Date(2027, 0, 31), deposits: [{ amount: 60, date: '31/08/2026' }, { amount: 60, date: '01/01/2027' }, { amount: 999, date: '31/07/2026' }, { amount: 999, date: '01/02/2027' }] })).fig;
  eq(jan.history.map(h => h.key), ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01'], 'across a year end');
  eq([jan.monthsSaved, jan.avgSaved], [2, 20], 'first and last day of the window, outside months left out');
  const neg = run(A({ deposits: [{ amount: 100, date: '01/11/2026' }, { amount: -700, date: '02/12/2026' }] })).fig;
  eq([neg.history[5].total, neg.monthsSaved, neg.avgSaved, neg.monthsToGoal, neg.goalMonthLabel], [-700, 1, 0, null, null], 'withdrawals: average never below 0, no date');
  const bad = run(A({ deposits: [null, 5, {}, { amount: 'x', date: '01/12/2026' }, { amount: 50, date: '31/02/2026' }, { amount: 50, date: '12/13/2026' }, { amount: 50, date: null }, { amount: '12.50', date: '1/12/2026' }] })).fig;
  eq(bad.history.map(h => h.total), [0, 0, 0, 0, 0, 12.5], 'junk deposit rows are skipped');
  const slow = run(A({ deposits: [{ amount: 0.06, date: '01/12/2026' }] })).fig;
  eq([slow.avgSaved, slow.monthsToGoal, slow.goalMonthLabel], [0.01, 1750000, null], 'over 50 years away: no month is named');
}
// ---- empty, junk: 0 or null, never NaN
{
  const junk = { totalIn: NaN, spendOut: 'abc', totalSave: Infinity, debts: 'x', cash: -5, price: null, pct: 'q', saved: undefined, deposits: 7, today: 'x', ready: { ok: false } };
  [[undefined], [{}], [junk], [{ debts: [null, { balance: 'x', min: NaN }, { balance: -5, min: 20 }], today: TODAY }]].forEach(([f], i) => {
    const r = run(f), s = JSON.stringify(r, (k, v) => typeof v === 'number' && !isFinite(v) ? 'BADNUM' : v), g = r.fig;
    ok(!/NaN|Infinity|undefined|BADNUM/.test(s), 'no NaN, case ' + i, s);
    eq([g.debtPayments, g.totalDebt, g.surplus, g.unassigned, g.goal, g.gap, g.avgSaved, g.payShare, g.debtToIncome, g.progress, g.ltvNow, g.ltvGoal, g.monthsToGoal, g.goalMonthLabel], [0, 0, 0, 0, 0, 0, 0, null, null, null, null, null, null, null], 'empty figures, case ' + i);
    eq([r.score.score, g.history.length], [0, 6], 'empty score, case ' + i);
  });
  eq(run(A({ pct: 0 })).fig.goal, 50000, 'deposit share defaults to 20%, as depositTarget()');
  const noInc = run(A({ totalIn: 0 }));
  eq([noInc.fig.payShare, noInc.fig.surplus, pts(noInc).payments, pts(noInc).left, pts(noInc).filled], [null, -1500, 0, 0, 6], 'no income');
}
// ---- reconciliation and wording across many cases
{
  const banned = /should|recommend|\bappl(y|ied|ication)|eligib|likely|approv|afford|borrow|lender|\u2014|\u2013|undefined|null|NaN/i;
  let texts = 0, bad = [];
  for (const totalIn of [0, 0.5, 1999.99, 2000]) for (const spendOut of [0, 500, 1700, 1900, 2000, 2600.4]) for (const min of [0, 35.5, 250, 500, 900]) for (const saved of [0, 1, 7500.25, 25000, 30000])
    for (const price of [0, 250000]) for (const cash of [0, 1200, 9000]) for (const dep of [[], [{ amount: 90, date: '01/12/2026' }], [{ amount: -90, date: '01/12/2026' }]]) {
      const r = run(A({ totalIn, spendOut, saved, price, cash, deposits: dep, debts: min ? [{ balance: 4000, min }] : [] })), P = r.score.parts;
      if (r.score.score !== P.reduce((a, p) => a + p.pts, 0) || !Number.isInteger(r.score.score) || P.some(p => p.pts < 0 || p.pts > p.max || !Number.isInteger(p.pts))) bad.push('sum');
      if (r.gaps.reduce((a, x) => a + x.lost, 0) !== 100 - r.score.score) bad.push('gaps do not add up to the points lost');
      if (r.gaps.some((x, i) => i && x.lost > r.gaps[i - 1].lost)) bad.push('order');
      P.map(p => p.why).concat(r.gaps.map(x => x.text)).forEach(t => { texts++; if (banned.test(t) || !/^[A-Z].*\.$/.test(t) || t.length > 190 || /-£|£-/.test(t)) bad.push(t); });
    }
  eq([...new Set(bad)].slice(0, 5), [], 'score, gaps and wording hold on every case (' + texts + ' sentences)');
}
console.log(fails ? 'FAILURES ' + fails : 'OK ' + n + ' checks');
process.exit(fails ? 1 : 0);
