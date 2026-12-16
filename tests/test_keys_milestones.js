// Keys Date as three milestones (owner, 13 Dec 2026, pitch deck v5 line: "Keys Date shown as three milestones (deposit ready,
// mortgage ready, keys)"). Golden figures worked by hand from the journey calculators in index.html (the JRNY_CALC block), the
// stamp duty engine (HB_UPGRADE_ENGINE) and the house builder's depositTarget(). Node only.
// Run: node tests/test_keys_milestones.js
const fs = require('fs'); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const html = fs.readFileSync(require('./lib/vi').INDEX, 'utf8');
const cut = (a, b) => { const p = html.split(a); if (p.length < 2) return null; return p[1].split(b)[0]; };
const sdl = cut('// <<HB_UPGRADE_ENGINE', '// HB_UPGRADE_ENGINE>>');
const calc = (cut('// <<JRNY_CALC', '// JRNY_CALC>>') || null) && cut('// <<JRNY_CALC', '// JRNY_CALC>>').replace(/^[^\n]*\n/, '');
const depLine = (html.match(/function depositTarget\(\)\{[^\n]*\}/) || [''])[0];
ok(!!calc, 'journey calculators are marked JRNY_CALC in index.html');
if (!calc) { console.log('FAILURES ' + fails); process.exit(0); }

function load(o) {
  const store = Object.assign({}, o.ls || {});
  const localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const f = new Function('localStorage', 'ovState', 'debtState', 'alState', 'state',
    sdl + depLine + calc + ';jrnyLoadState();return{journeyState,jrnyMilestones,jrnyKeysDate,jrnyMaxMortgage,jrnyBorrowBasis,jrnyCashTarget,jrnySaveState,jrnyStampDuty};');
  const E = f(localStorage, { income: [{ amount: o.income }], expenses: [{ amount: o.expenses }] }, { debts: o.debts || [] },
    { cashAccounts: o.cash || [] }, { target: o.price, depositPct: o.depPct || 10, saved: o.saved || 0 });
  Object.assign(E.journeyState.profile, o.profile || {});
  E.store = () => store; return E;
}
const NOW = new Date(2027, 0, 15);   // 15 Jan 2027
const ym = d => d ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') : null;

// A: no debt, emergency fund met, £250k home, 10% deposit, £5k saved, £1k a month spare, gross £55k, credit good, England FTB
const base = { income: 3000, expenses: 2000, price: 250000, saved: 5000, cash: [{ balance: 10000 }],
  profile: { creditHealth: 'good', grossAnnualIncome: 55000 } };
let E = load(base), M = E.jrnyMilestones(NOW);
ok(M.deposit.deposit === 25000 && M.deposit.stamp === 0 && M.deposit.fees === 2100 && M.deposit.target === 27100, 'A: cash target = £25,000 deposit + £0 stamp duty (FTB) + £2,100 fees');
ok(M.deposit.months === 23 && ym(M.deposit.date) === '2028-12', 'A: deposit ready in 23 months (Dec 2028) [' + M.deposit.months + ']');
ok(M.mortgage.months === 20 && ym(M.mortgage.date) === '2028-09', 'A: mortgage ready when the five checks pass, month 20 (Sep 2028) [' + M.mortgage.months + ']');
ok(M.keys.months === 26 && ym(M.keys.date) === '2029-03' && M.keys.window === 3, 'A: keys = later of the two + 3 month buying window, month 26 (Mar 2029) [' + M.keys.months + ']');
ok(ym(E.jrnyKeysDate(NOW)) === '2029-03', 'A: jrnyKeysDate returns the keys milestone date');
ok(E.jrnyBorrowBasis() === 'gross' && E.jrnyMaxMortgage() === 247500, 'A: borrowing is 4.5 x gross yearly pay (£247,500)');

// B: credit unknown means no mortgage-ready date and so no keys date; deposit ready still dated
E = load(Object.assign({}, base, { profile: { creditHealth: 'unknown', grossAnnualIncome: 55000 } })); M = E.jrnyMilestones(NOW);
ok(M.deposit.months === 23 && M.mortgage.date === null && M.mortgage.reason === 'credit-unknown' && M.keys.date === null && E.jrnyKeysDate(NOW) === null,
  'B: credit unknown: deposit dated, mortgage ready and keys undated');
E = load(Object.assign({}, base, { profile: { creditHealth: 'fair', grossAnnualIncome: 55000 } })); M = E.jrnyMilestones(NOW);
ok(M.mortgage.date === null && M.mortgage.reason === 'credit', 'B: credit fair: no mortgage-ready date, reason credit');

// C: a £3k debt at 0% (min £100) clears in 3 months, then saving starts; buying window edited to 6 months
E = load(Object.assign({}, base, { debts: [{ balance: 3000, rate: 0, min: 100 }], profile: { creditHealth: 'excellent', grossAnnualIncome: 55000, buyingWindowMonths: 6 } }));
M = E.jrnyMilestones(NOW);
ok(M.deposit.months === 26 && M.mortgage.months === 23 && M.keys.months === 32 && M.keys.window === 6,
  'C: debt first: deposit 26, mortgage ready 23, keys 26 + 6 = 32 [' + [M.deposit.months, M.mortgage.months, M.keys.months] + ']');

// D: one stamp duty source: £280k FTB in England is £0 (old journey nil band £250k gave £1,500); not FTB = standard SDLT
E = load(Object.assign({}, base, { price: 280000 })); ok(E.jrnyStampDuty() === 0, 'D: £280k FTB England stamp duty £0');
E = load(Object.assign({}, base, { price: 400000 })); ok(E.jrnyStampDuty() === 5000, 'D: £400k FTB England £5,000');
E = load(Object.assign({}, base, { price: 400000, profile: { firstTimeBuyer: false } })); ok(E.jrnyStampDuty() === 10000, 'D: £400k not FTB England £10,000');
E = load(Object.assign({}, base, { price: 300000, profile: { region: 'sco' } })); ok(E.jrnyStampDuty() === 4000, 'D: Scotland FTB £300k uses LBTT (£4,000)');

// E: no gross pay: borrowing falls back to take-home x 12 x 4.5 and says so
E = load(Object.assign({}, base, { profile: { creditHealth: 'good' } }));
ok(E.jrnyBorrowBasis() === 'takehome' && E.jrnyMaxMortgage() === 162000, 'E: no gross pay: take-home x 12 x 4.5 = £162,000, basis takehome');
M = E.jrnyMilestones(NOW);
ok(M.mortgage.months === 83, 'E: affordability needs £88k saved, month 83 [' + M.mortgage.months + ']');

// F: old saved data (no new fields) loads unchanged; new fields default; save keeps old fields
const old = { profile: { monthlyTakeHome: 2400, mortgageTermYears: 30, interestRateEst: 5, depositTargetPct: 15, creditHealth: 'good', efMonths: 6 }, onboarded: true, rentMonthly: 900 };
E = load({ income: 0, expenses: 0, price: 200000, ls: { pos_journey: JSON.stringify(old) } });
const p = E.journeyState.profile;
ok(p.monthlyTakeHome === 2400 && p.mortgageTermYears === 30 && p.depositTargetPct === 15 && p.efMonths === 6 && E.journeyState.rentMonthly === 900, 'F: old profile fields kept');
ok(!('grossAnnualIncome' in p) && !('region' in p) && !('firstTimeBuyer' in p) && !('buyingWindowMonths' in p), 'F: new fields are not written until set (saved data unchanged)');
ok(E.jrnyBorrowBasis() === 'takehome' && E.jrnyStampDuty() === 0 && E.jrnyMilestones(NOW).keys.window === 3, 'F: missing fields read as defaults (no gross pay, England first-time buyer, 3 month window)');
E.jrnySaveState(); const back = JSON.parse(E.store().pos_journey);
ok(back.profile.depositTargetPct === 15 && back.rentMonthly === 900 && Object.keys(back.profile).join() === Object.keys(old.profile).join(), 'F: saving keeps the old fields and adds nothing unset');

// G: owned (mortgage active) shows no milestones
E = load(base); E.journeyState.mortgageActive = true; E.journeyState.mortgageBalance = 100000;
ok(E.jrnyMilestones(NOW).owned === true && E.jrnyKeysDate(NOW) === null, 'G: once bought, no keys date');

console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED');
