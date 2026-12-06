// v0.96 round 2 item 62 (owner, 1 Dec 2026): "verify Avalanche = highest rate first, Snowball = smallest balance first".
// Pure logic: debtOrder(debts, method) is the one ordering used by the cards and the interest maths; ties are broken the same way every time.
require('./lib/vi');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 900, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); });
  await page.goto(require('./lib/vi').FILE_URL); await page.waitForTimeout(1500);
  const R = await page.evaluate(() => {
    if (typeof debtOrder !== 'function') return { missing: true };
    const D = [{ id: 'A', rate: 25, balance: 500, min: 25 }, { id: 'B', rate: 5, balance: 5000, min: 100 }, { id: 'C', rate: 19, balance: 200, min: 10 }];
    const ids = (a, m) => debtOrder(a, m).map(d => d.id).join('');
    const T = [{ id: 'X', rate: 20, balance: 900, min: 30 }, { id: 'Y', rate: 20, balance: 300, min: 30 }, { id: 'Z', rate: 10, balance: 300, min: 30 }];
    const E = [{ id: 'P', rate: 30, balance: 0, min: 5 }, { id: 'Q', rate: 1, balance: 50, min: 5 }];
    const mn = calcDebtInterestTotal(D, 'min').interest, av = calcDebtInterestTotal(D, 'avalanche').interest, sn = calcDebtInterestTotal(D, 'snowball').interest;
    return { aval: ids(D, 'avalanche'), snow: ids(D, 'snowball'), tieA: ids(T, 'avalanche'), tieS: ids(T, 'snowball'), done: ids(E, 'avalanche'), mn, av, sn };
  });
  ok(!R.missing, 'debtOrder exists');
  if (!R.missing) {
    ok(R.aval === 'ACB', 'Avalanche = highest rate first (A 25%, C 19%, B 5%): ' + R.aval);
    ok(R.snow === 'CAB', 'Snowball = smallest balance first (C 200, A 500, B 5000): ' + R.snow);
    ok(R.tieA === 'YXZ', 'Avalanche tie on rate: smaller balance first: ' + R.tieA);
    ok(R.tieS === 'YZX' || R.tieS === 'ZYX', 'Snowball tie on balance: higher rate first (Y before Z): ' + R.tieS);
    ok(R.done === 'QP', 'cleared debts go last: ' + R.done);
    ok(R.av <= R.sn + 0.005 && R.sn <= R.mn + 0.005, 'interest: Avalanche ' + R.av.toFixed(2) + ' <= Snowball ' + R.sn.toFixed(2) + ' <= minimums ' + R.mn.toFixed(2));
  }
  ok(!errs.length, 'no page errors ' + errs.join('|'));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
