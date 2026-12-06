// Level 2 mortgage equity (owner, 29 Nov 2026: "real by default allowing an advanced manual option"). The Level 2 house fills with the
// share of the home owned today, worked from the person's own mortgage: the real monthly repayment schedule when a rate is entered,
// equal steps from start to end (labelled estimate) when it is not, their statement figures when they opt in, and the typed balance
// (as before) when no start month is given. Run: node tests/test_hb_l2_equity.js
//
// Hand-worked golden case (interest worked monthly: monthly rate = annual rate / 12, charged on the opening balance):
//   £200,000 borrowed, 4.5%, 25 years (300 payments). r = 0.045 / 12 = 0.00375.
//   payment P = B r / (1 - (1 + r)^-n) = 200000 * 0.00375 / (1 - 1.00375^-300) = £1,111.664956 -> £1,111.66
//   month 1: interest = 200000 * 0.00375 = £750.00; capital = 1111.664956 - 750 = £361.664956 -> £361.66; balance £199,638.34
//   after 60 payments: B (1 + r)^60 - P ((1 + r)^60 - 1) / r = £175,715.8068 -> £175,715.81
//   valuation £250,000, deposit £50,000: equity = 250000 - 175715.81 = £74,284.19 (29.71% of the home)
//   no rate (estimate): equal steps, balance = 200000 * (1 - 60/300) = £160,000.00, equity £90,000.00
// Logged payments are overpayments on top of the schedule (owner, 29 Nov 2026: "1"), never the regular payment:
//   £10,000 logged in month 13 (the 13th month of the loan, after 12 payments: balance 195,569.3801), taken off at the start of that month,
//   payment unchanged. After 60 payments: 175,715.8068 - 10,000 x 1.00375^48 (= 11,968.1438) = £163,747.6631 -> £163,747.66.
//   It clears when 195,569.3801 - 10,000 = 185,569.3801 is paid at £1,111.66: n = -ln(1 - 185,569.38 x 0.00375 / 1,111.665) / ln 1.00375
//   = 262.75, so 263 more payments, 275 in all: 25 months shaved (2y 1m). Interest: £133,499.49 on the contract, £115,427.00 with it: £18,072.49 saved.
// Payments logged before the schedule was turned on (QC, 29 Nov 2026): before Level 2 had a schedule, "Pay off the mortgage" was the
// only way to record any payment, so those logs are most likely regular payments the schedule already counts. state.mortgage.overFrom
// (set when the start is first saved or moves) marks the moment; only payments on or after it count. Same loan, £10,000 logged in month 13:
//   overFrom today (logged before it): left out, balance after 60 payments stays £175,715.81 (the basis line names it as left out).
//   answer yes (overFrom = the start month): it counts, £163,747.66 as in the golden overpayment case. No overFrom (old saves): all count.
//   two payments of £1,111.66: "You have 2 logged payments (£2,223.32)".
// Equity is the true figure (owner, 29 Nov 2026: "Show the true figure"): value - balance, no deposit floor.
//   valuation £150,000, balance £175,715.81: equity -£25,715.81, shown as "Negative equity: £25,715.81"; the house fill is 0.
//   valuation £240,000 (bought at £250,000 with £50,000 down), balance £199,000: equity £41,000, below the deposit and shown as is.
require('./lib/vi');
const fs = require('fs'); const { chromium } = require('playwright'); const routeThree = require('./three_route');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const near = (a, b, t) => Math.abs(a - b) <= t;

// ── 1. the pure engine (node) ────────────────────────────────────
const html = fs.readFileSync(require('./lib/vi').INDEX, 'utf8');
const code = html.split('// <<HB_MORTGAGE_ENGINE')[1].split('// HB_MORTGAGE_ENGINE>>')[0];
let E = null; try { E = new Function(code + ';return{hbSimulate,hbL2Schedule};')(); } catch (e) { ok(false, 'hbL2Schedule is in the mortgage engine block (' + e.message + ')'); }
if (E) {
  const P = 200000 * 0.00375 / (1 - Math.pow(1.00375, -300));
  const B60 = 200000 * Math.pow(1.00375, 60) - P * (Math.pow(1.00375, 60) - 1) / 0.00375;
  ok(near(P, 1111.664956, 1e-6) && near(B60, 175715.8068, 1e-4), 'hand-worked figures: payment £' + P.toFixed(6) + ', balance after 60 £' + B60.toFixed(4));
  const real = { borrowed: 200000, start: '2026-11', end: '2051-11', rate: 4.5, value: 250000, deposit: 50000, typedBal: 199000 };
  let s = E.hbL2Schedule(real, '2026-11');
  ok(s.mode === 'real' && s.how === 'schedule' && s.k === 0 && s.n === 300 && s.bal === 200000, 'start month: real schedule, 0 of 300 payments made, £200,000 owed (' + s.mode + ', ' + s.k + '/' + s.n + ')');
  ok(near(s.pay, 1111.66, 0.005) && near(s.interest, 750, 0.005) && near(s.capital, 361.66, 0.005), 'first payment £' + (s.pay || 0).toFixed(2) + ': interest £' + (s.interest || 0).toFixed(2) + ', capital £' + (s.capital || 0).toFixed(2));
  ok(near(s.equity, 50000, 0.005) && near(s.own, 0.2, 1e-9), 'on day one the house shows the deposit: £' + s.equity + ' (' + (s.own * 100).toFixed(2) + '%)');
  s = E.hbL2Schedule(real, '2031-11');
  const sim = E.hbSimulate({ loan: 200000, termMonths: 300, start: '2026-11-01', products: [{ months: null, type: 'fixed', rate: 4.5 }], interestMode: 'monthly' });
  ok(s.k === 60 && near(s.bal, 175715.81, 0.005) && near(s.bal, sim.schedule[59].close, 1e-6), 'after 5 years the balance is £' + s.bal.toFixed(2) + ' (hbSimulate month 60: £' + sim.schedule[59].close.toFixed(2) + ')');
  ok(near(s.equity, 74284.19, 0.005) && near(s.own, 74284.1932 / 250000, 1e-6), 'equity after 5 years £' + s.equity.toFixed(2) + ' (' + (s.own * 100).toFixed(2) + '%)');
  const lin = 200000 / 300 * 60; ok(200000 - s.bal < lin, 'early years are mostly interest: £' + (200000 - s.bal).toFixed(0) + ' of capital paid, less than the equal-step £' + lin.toFixed(0));
  const nr = E.hbL2Schedule(Object.assign({}, real, { rate: null }), '2031-11');
  ok(nr.mode === 'estimate' && nr.how === 'equal' && near(nr.bal, 160000, 0.005) && near(nr.equity, 90000, 0.005), 'no rate: equal steps, labelled estimate, £' + nr.bal + ' owed, £' + nr.equity + ' equity');
  const nr2 = E.hbL2Schedule(Object.assign({}, real, { rate: null }), '2032-11');
  ok(near(nr.bal - nr2.bal, 200000 / 300 * 12, 0.005), 'equal steps: the same £8,000 a year');
  // advanced: the statement balance and its month anchor the schedule; the monthly overpayment counts
  const adv = Object.assign({}, real, { adv: { on: true, bal: 180000, at: '2030-11', over: 0 } });
  let a = E.hbL2Schedule(adv, '2030-11');
  ok(a.mode === 'manual' && a.bal === 180000 && a.n === 252 && near(a.equity, 70000, 0.005), 'advanced: the statement balance is used as at its month (£' + a.bal + ', ' + a.n + ' payments left)');
  a = E.hbL2Schedule(adv, '2031-11');
  const sa = E.hbSimulate({ loan: 180000, termMonths: 252, start: '2030-11-01', products: [{ months: null, type: 'fixed', rate: 4.5 }], interestMode: 'monthly' });
  ok(near(a.bal, sa.schedule[11].close, 1e-6), 'advanced: carried forward 12 payments at their rate to £' + a.bal.toFixed(2));
  const ao = E.hbL2Schedule(Object.assign({}, real, { adv: { on: true, bal: 180000, at: '2030-11', over: 100 } }), '2031-11');
  ok(near(a.bal - ao.bal, 1200 + 0, 30) && ao.bal < a.bal, 'advanced: £100 a month overpaid lowers the balance by about £1,200 a year (£' + (a.bal - ao.bal).toFixed(2) + ')');
  const aoff = E.hbL2Schedule(Object.assign({}, real, { adv: { on: false, bal: 180000, at: '2030-11', over: 100 } }), '2031-11');
  ok(aoff.mode === 'real' && near(aoff.bal, E.hbL2Schedule(real, '2031-11').bal, 1e-9), 'advanced switched off: back to the real schedule');
  // no start month: the typed balance, as today
  const ty = E.hbL2Schedule({ typedBal: 150000, value: 250000, deposit: 50000, rate: 4.5, end: '2051-11' }, '2031-11');
  ok(ty.mode === 'typed' && ty.bal === 150000 && ty.equity === 100000, 'no start month: the typed balance is used as today (' + ty.mode + ', £' + ty.bal + ')');
  // caps and floors
  const cap = E.hbL2Schedule(Object.assign({}, real, { value: 250000 }), '2060-01');
  ok(cap.bal === 0 && cap.equity === 250000 && cap.own === 1 && cap.k === 300, 'past the end of the term: mortgage free, equity = valuation (never above it)');
  const low = E.hbL2Schedule({ typedBal: 240000, value: 250000, deposit: 50000 }, '2031-11');
  ok(low.equity === 10000 && near(low.own, 0.04, 1e-9), 'no deposit floor: typed £240,000 on a £250,000 home is £' + low.equity + ' of equity');
  // (b) negative equity: valuation £150,000, balance £175,715.81
  const ne = E.hbL2Schedule({ typedBal: 175715.81, value: 150000, deposit: 50000 }, '2031-11');
  ok(near(ne.equity, -25715.81, 0.005) && ne.own === 0, '(b) negative equity: £' + ne.equity.toFixed(2) + ', house fill ' + ne.own + ' (no negative fill, no deposit floor)');
  const ne2 = E.hbL2Schedule(Object.assign({}, real, { value: 150000 }), '2031-11');
  ok(near(ne2.equity, 150000 - 175715.8068, 1e-3) && ne2.own === 0, '(b) on the real schedule: value £150,000 less £175,715.81 owed = £' + ne2.equity.toFixed(2));
  // (c) value just below the price but above the balance: equity below the deposit, shown as is
  const vc = E.hbL2Schedule({ typedBal: 199000, value: 240000, deposit: 50000 }, '2031-11');
  ok(vc.equity === 41000 && near(vc.own, 41000 / 240000, 1e-12), '(c) value £240,000, owed £199,000: equity £' + vc.equity + ' (below the £50,000 deposit, shown as is)');
  const over = E.hbL2Schedule({ typedBal: -5, value: 250000, deposit: 50000 }, '2031-11');
  ok(over.equity === 250000 && over.own === 1, 'a negative balance never shows more than the valuation');
  const io = E.hbL2Schedule(Object.assign({}, real, { repayment: 'interest-only' }), '2031-11');
  ok(io.bal === 200000 && io.equity === 50000 && near(io.interest, 750, 0.005) && near(io.capital, 0, 1e-9), 'interest-only: the capital stays owed, equity stays at the deposit (£' + io.equity + ')');
  const iol = E.hbL2Schedule(Object.assign({}, real, { repayment: 'interest-only', lumps: [{ ym: '2028-11', amount: 10000 }] }), '2031-11');
  ok(near(iol.bal, 190000, 0.005) && near(iol.equity, 60000, 0.005), 'interest-only: equity is the deposit plus capital paid (£10,000 lump: £' + iol.equity + ')');
  // logged payments since the start are overpayments on top of the schedule
  const lp = E.hbL2Schedule(Object.assign({}, real, { lumps: [{ ym: '2028-11', amount: 10000 }, { ym: '2020-01', amount: 999 }] }), '2031-11');
  const slp = E.hbSimulate({ loan: 200000, termMonths: 300, start: '2026-11-01', products: [{ months: null, type: 'fixed', rate: 4.5 }], interestMode: 'monthly', over: { lumps: [{ month: 25, amount: 10000 }] } });
  ok(near(lp.bal, slp.schedule[59].close, 1e-6), 'a logged £10,000 overpayment in month 25 (one before the start is ignored): £' + lp.bal.toFixed(2));
  ok(lp.lumpN === 1 && lp.lumpSum === 10000 && s.lumpN === 0 && s.lumpSum === 0, 'the engine reports the overpayments it counted (' + lp.lumpN + ', £' + lp.lumpSum + '), for the basis line');
  const now = E.hbL2Schedule(Object.assign({}, real, { lumps: [{ ym: '2031-11', amount: 1000 }] }), '2031-11');
  ok(near(now.bal, s.bal - 1000, 1e-6), 'a payment logged this month shows straight away');
  // (a) golden overpayment: £10,000 logged in month 13 (2027-11, 12 payments after the 2026-11 start)
  const r_ = 0.00375, B12 = 200000 * Math.pow(1 + r_, 12) - P * (Math.pow(1 + r_, 12) - 1) / r_, B60x = B60 - 10000 * Math.pow(1 + r_, 48);
  const left = Math.ceil(-Math.log(1 - (B12 - 10000) * r_ / P) / Math.log(1 + r_));
  let hb = 200000, hi = 0, hm = 0; while (hb > 0.005 && hm < 300) { hm++; if (hm === 13) hb -= 10000; const i = hb * r_; hi += i; hb = hb + i - Math.min(P, hb + i); }
  const conInt = P * 300 - 200000;
  ok(near(B60x, 163747.6631, 1e-4) && left === 263 && hm === 275 && near(conInt - hi, 18072.49, 0.005), 'hand-worked overpayment: £' + B60x.toFixed(4) + ' after 60, ' + (12 + left) + ' payments in all, £' + (conInt - hi).toFixed(2) + ' interest saved');
  const ov = E.hbL2Schedule(Object.assign({}, real, { lumps: [{ ym: '2027-11', amount: 10000 }] }), '2031-11');
  ok(near(ov.bal, 163747.66, 0.005) && near(ov.bal, B60x, 1e-6), '(a) £10,000 overpaid in month 13: £' + ov.bal.toFixed(2) + ' owed after 60 payments (closed form £' + B60x.toFixed(2) + ')');
  ok(near(s.bal - ov.bal, 10000 * Math.pow(1 + r_, 48), 1e-6), '(a) the overpayment comes off once, on top of the scheduled capital (£' + (s.bal - ov.bal).toFixed(2) + ' less owed, with the interest it saved)');
  ok(ov.months === 275 && ov.shaved === 25 && near(ov.intSavedAll, conInt - hi, 0.01), '(a) clears in ' + ov.months + ' payments: ' + ov.shaved + ' months shaved, £' + (ov.intSavedAll || 0).toFixed(2) + ' interest saved');
  ok(near(ov.cBal, B60, 1e-6) && ov.intSaved > 0 && near(ov.pay, P, 1e-6), '(a) the regular payment is unchanged (£' + (ov.pay || 0).toFixed(2) + ') and the contract alone would leave £' + (ov.cBal || 0).toFixed(2));
  const ovt = E.hbL2Schedule(Object.assign({}, real, { typedBal: 5, lumps: [{ ym: '2027-11', amount: 10000 }] }), '2031-11');
  ok(near(ovt.bal, ov.bal, 1e-9), '(a) the typed balance plays no part on the schedule, so a payment is never counted twice');
  const est = E.hbL2Schedule(Object.assign({}, real, { rate: null, lumps: [{ ym: '2027-11', amount: 10000 }] }), '2031-11');
  ok(near(est.bal, 150000, 0.005) && est.free === '2050-08', 'estimate: £10,000 overpaid comes off the equal steps once (£' + est.bal + ') and the end comes forward to ' + est.free);
  // bad input
  const bad = E.hbL2Schedule({ borrowed: 'abc', start: '2026-13', end: 'x', rate: NaN, value: NaN, deposit: undefined, typedBal: '' }, '2031-11');
  ok(bad.mode === 'typed' && bad.bal === 0 && bad.equity === 0 && bad.own === 0 && isFinite(bad.own), 'empty and NaN input: typed mode, zeros, no NaN');
  const zr = E.hbL2Schedule(Object.assign({}, real, { rate: 0 }), '2031-11');
  ok(zr.mode === 'real' && near(zr.bal, 160000, 1e-6), 'a 0% rate is a real schedule with equal capital (£' + zr.bal + ')');
}

// ── 2. the app (browser) ─────────────────────────────────────────
const ym = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
const addM = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return d; };
const START = ym(addM(-60)), TODAY = new Date().toISOString().slice(0, 10);
const base = { saved: 50000, target: 250000, houseType: 'semi', depositPct: 20, deposits: [{ amount: 50000, date: '01/10/2021' }], prices: { semi: 250000 },
  houseMode: 'purchased', mortgageActive: true, mortgageBalance: 199000, valuation: 250000, purchase: { price: 250000, deposit: 50000, depositTarget: 50000, date: '2021-10-01' }, payments: [] };
const withM = (m) => Object.assign({}, base, { mortgage: Object.assign({ lender: 'Test Building Society', rate: 4.5, fixEnd: null, termYears: 20, entered: TODAY }, m) });
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' }); await routeThree(ctx);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.addInitScript(() => { localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', pro: true })); localStorage.setItem('vi_pioneer', 'true'); });
  const open = async (ht3) => {
    await p.goto(require('./lib/vi').FILE_URL); await p.evaluate((s) => localStorage.setItem('ht3', JSON.stringify(s)), ht3);
    await p.goto(require('./lib/vi').FILE_URL); await p.waitForTimeout(1200); await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal{display:none!important}' });
    await p.evaluate(() => showTab('house')); await p.waitForTimeout(600);
    return p.evaluate(() => { const t = (s) => (document.querySelector(s) || {}).textContent || ''; const sm = hbSceneMode();
      return { sm, n: typeof hbL2Now === 'function' ? hbL2Now() : null, basis: t('.hb-basis'), stx: t('#hb-hud .hb-stx4'), panel: t('#hb-hud'), prog: hbL2Progress(), own: hbL2Own(),
        btn: t('#btnAdd'), btnAria: (document.getElementById('hb-lay') || { getAttribute: () => '' }).getAttribute('aria-label') || '', tag: t('#hb3d-rowlabel') || t('.hb3d-rowlabel') }; });
  };
  // old saved data: a mortgage without the new fields loads and uses the typed balance, as before
  let r = await open(withM({}));
  ok(r.n && r.n.mode === 'typed' && near(r.sm.eq, (250000 - 199000) / 250000, 1e-9), 'old saved mortgage (no start month) loads: typed balance, house ' + (r.sm.eq * 100).toFixed(1) + '%');
  ok(/typed/i.test(r.basis) && /when your mortgage started/i.test(r.basis), 'it says the typed balance is used and asks for the start month: ' + r.basis.slice(0, 160));
  ok(/£199,000/.test(r.stx), 'still owed tile shows the typed balance');
  // default: the real schedule from the start month
  r = await open(withM({ start: START, borrowed: 200000 }));
  const exp = r.n && r.n.bal;
  ok(r.n && r.n.mode === 'real' && r.n.k === 60 && r.n.n === 300 && near(exp, 175715.81, 0.005), 'real schedule: 60 of 300 payments made, £' + (exp || 0).toFixed(2) + ' owed');
  ok(near(r.sm.eq, (250000 - 175715.8068) / 250000, 1e-6) && near(r.own, r.sm.eq, 1e-12), 'the 3D house fills to the equity share ' + (r.sm.eq * 100).toFixed(2) + '%');
  ok(near(r.prog, (200000 - exp) / 200000, 1e-9) && near(r.sm.paid, r.prog, 1e-12), 'the paid share follows the same balance (' + (r.prog * 100).toFixed(2) + '%)');
  ok(/Real schedule/.test(r.basis) && /Early payments are mostly interest, so your share of the house grows slowly at first/.test(r.basis), 'mode and explanation shown: ' + r.basis.slice(0, 200));
  ok(/£175,716/.test(r.stx) && /still owed/.test(r.stx), 'still owed tile matches the schedule: ' + r.stx.replace(/\s+/g, ' ').slice(0, 120));
  const endTxt = new Date(addM(240).getTime()).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  ok(r.stx.indexOf(endTxt) >= 0, 'mortgage-free tile is the end of the term (' + endTxt + ')');
  ok(/You own £74,284 of your home \(29\.7%\)/.test(r.panel), 'the panel states the same equity: ' + (r.panel.match(/You own[^)]*\)/) || [''])[0]);
  ok(/Not regulated by the FCA\. Not financial advice\./.test(r.panel), 'FCA line visible in the Level 2 panel');
  // no rate: equal steps, labelled estimate, no interest figures invented
  r = await open(withM({ start: START, borrowed: 200000, rate: null }));
  ok(r.n && r.n.mode === 'estimate' && near(r.n.bal, 160000, 0.005) && /Estimate/.test(r.basis) && /equal steps/i.test(r.basis), 'no rate: equal steps labelled estimate (£' + (r.n && r.n.bal) + ')');
  ok(!/interest slain[^–]*£/.test(r.stx) && /add your rate/i.test(r.stx), 'no rate: no interest figure is invented in the tiles: ' + r.stx.replace(/\s+/g, ' ').slice(0, 160));
  // advanced: their statement
  const SAT = ym(addM(-12));
  r = await open(withM({ start: START, borrowed: 200000, adv: { on: true, bal: 180000, at: SAT, over: 100 } }));
  ok(r.n && r.n.mode === 'manual' && r.n.k === 12 && r.n.bal < 180000 && /Your statement figures/.test(r.basis) && /£180,000/.test(r.basis) && /£100 a month/.test(r.basis), 'advanced: statement figures used and named (£' + (r.n && r.n.bal.toFixed(2)) + ')');
  ok(r.n && near(r.sm.eq, (250000 - r.n.bal) / 250000, 1e-9), 'advanced: the house follows the statement balance');
  // a payment logged with "Pay off the mortgage" lowers the house balance straight away in schedule mode
  r = await open(Object.assign(withM({ start: START, borrowed: 200000 }), { payments: [{ amount: 1000, date: new Date().toLocaleDateString('en-GB') }] }));
  ok(r.n && near(r.n.bal, exp - 1000, 0.01), 'a payment logged today counts as an overpayment (£' + (r.n && r.n.bal.toFixed(2)) + ')');
  ok(/Overpay the mortgage/.test(r.btn) && /Overpay your mortgage/.test(r.btnAria), 'schedule mode: the button reads "Overpay the mortgage" (' + r.btn + ')');
  // (a) in the app: £10,000 logged in month 13 of a 300-month mortgage that started 60 months ago
  const M13 = addM(-48); M13.setDate(15);
  r = await open(Object.assign(withM({ start: START, borrowed: 200000 }), { payments: [{ amount: 10000, date: M13.toLocaleDateString('en-GB') }] }));
  ok(r.n && near(r.n.bal, 163747.66, 0.005) && /£163,748/.test(r.stx), '(a) app: £' + (r.n && r.n.bal.toFixed(2)) + ' owed, still owed tile ' + (r.stx.match(/£[\d,]+/) || [''])[0]);
  const free275 = addM(-60 + 275).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  ok(r.stx.indexOf(free275) >= 0 && /2y 1m\s*months shaved/.test(r.stx) && /£18,072\s*interest slain/.test(r.stx), '(a) tiles follow: mortgage-free ' + free275 + ', 2y 1m shaved, £18,072 interest slain: ' + r.stx.replace(/\s+/g, ' ').slice(0, 200));
  ok(near(r.sm.eq, (250000 - r.n.bal) / 250000, 1e-9), '(a) the house fills to the same balance');
  // logging a payment in schedule mode: off the schedule balance once, never capped by the old typed balance
  const pay = await p.evaluate(() => { const b0 = hbL2Bal(); state.mortgageBalance = 500; hbPayMortgage(2000); return { b0: b0, b1: hbL2Bal(), n: state.payments.length, last: state.payments[state.payments.length - 1].amount }; });
  ok(near(pay.b0 - pay.b1, 2000, 1e-6) && pay.last === 2000, 'Overpay the mortgage: £2,000 comes off the schedule balance once (£' + (pay.b0 - pay.b1).toFixed(2) + ')');
  // (b) negative equity in the app: valued at £150,000 with £175,715.81 still owed
  r = await open(Object.assign(withM({ start: START, borrowed: 200000 }), { valuation: 150000 }));
  ok(/Negative equity: £25,715\.81/.test(r.panel) && r.sm.eq === 0 && r.own === 0, '(b) app: "' + (r.panel.match(/Negative equity:[^.]*\.\d\d/) || [''])[0] + '", house fill ' + r.sm.eq);
  ok(!/You own/.test(r.panel) && /NEGATIVE EQUITY £25,716/.test(r.tag), '(b) no "You own" line; the house tag says negative equity: ' + r.tag);
  // (c) valued just below the price, above the balance: equity below the deposit, as is
  r = await open(Object.assign(withM({}), { valuation: 240000 }));
  ok(/You own £41,000 of your home \(17\.1%\)/.test(r.panel) && near(r.sm.eq, 41000 / 240000, 1e-9), '(c) app: ' + (r.panel.match(/You own[^)]*\)/) || [''])[0]);
  ok(/Pay off the mortgage/.test(r.btn), 'typed balance: the button keeps "Pay off the mortgage"');
  // past the end: mortgage free
  r = await open(withM({ start: ym(addM(-320)), borrowed: 200000, termYears: 1, entered: ym(addM(-300)) + '-01' }));
  ok(r.n && r.n.bal === 0 && r.sm.mode === 'complete', 'a mortgage past its end shows as mortgage free (' + (r.sm && r.sm.mode) + ')');
  // overFrom: payments logged before the schedule was turned on stay out unless the person says yes (QC, 29 Nov 2026)
  const NOWISO = new Date().toISOString(), m13d = M13.toLocaleDateString('en-GB');
  r = await open(Object.assign(withM({ start: START, borrowed: 200000, overFrom: NOWISO }), { payments: [{ amount: 10000, date: m13d }, { amount: 1000, date: new Date().toLocaleDateString('en-GB') }] }));
  ok(r.n && near(r.n.bal, exp, 0.005) && r.n.lumpN === 0, 'payments dated before overFrom (one earlier today, no time) leave the balance unchanged: £' + (r.n && r.n.bal.toFixed(2)));
  ok(/No overpayments logged/.test(r.basis) && /2 earlier logged payments \(£11,000\) left out/.test(r.basis), 'the basis line says none counted and names the ones left out: ' + (r.basis.match(/No overpayments[^.]*\.[^.]*\./) || [''])[0]);
  const op = await p.evaluate(() => { const b0 = hbL2Bal(); hbPayMortgage(2000); const t = (document.querySelector('.hb-basis') || {}).textContent || ''; return { b0, b1: hbL2Bal(), at: state.payments[state.payments.length - 1].at, t }; });
  ok(near(op.b0 - op.b1, 2000, 1e-6) && typeof op.at === 'string' && op.at >= NOWISO, 'a payment logged after overFrom comes off once (£' + (op.b0 - op.b1).toFixed(2) + ') and carries its time');
  ok(/1 logged overpayment \(£2,000\) counted/.test(op.t), 'the basis line shows the count and sum: ' + (op.t.match(/\d+ logged overpayments? \([^)]*\) counted/) || [''])[0]);
  r = await open(Object.assign(withM({ start: START, borrowed: 200000, overFrom: ym(addM(-50)) + '-01' }), { payments: [{ amount: 10000, date: m13d }] }));
  ok(r.n && near(r.n.bal, 163747.66, 0.005) && /1 logged overpayment \(£10,000\) counted/.test(r.basis), 'a payment on or after overFrom counts once: £' + (r.n && r.n.bal.toFixed(2)));
  // the prompt: turning the schedule on with earlier payments logged asks once; no (the default) leaves them out, yes counts them
  const P2 = addM(-47); P2.setDate(15);
  const askOpen = async (pays) => { await open(Object.assign(withM({}), { payments: pays })); await p.evaluate(() => hbOpenMortgageEntry(false)); await p.waitForTimeout(150);
    await p.fill('#hbm-start', START); await p.click('#hbm-save'); await p.waitForTimeout(400);
    return p.evaluate(() => { const o = document.getElementById('hbo-ov'); return { q: o ? o.textContent : '', modal: !!(o && o.querySelector('[role=dialog]')), focus: document.activeElement && document.activeElement.id, from: state.mortgage.overFrom, bal: hbL2Bal() }; }); };
  let q = await askOpen([{ amount: 1111.66, date: m13d }, { amount: 1111.66, date: P2.toLocaleDateString('en-GB') }]);
  ok(q.modal && /You have 2 logged payments \(£2,223\.32\)\. Count them as overpayments on top of your repayments\?/.test(q.q) && /Not regulated by the FCA\. Not financial advice\./.test(q.q), 'the app asks in its own modal: ' + q.q.slice(0, 120));
  ok(q.focus === 'hbo-no' && typeof q.from === 'string' && q.from >= NOWISO && near(q.bal, exp, 0.01), 'until answered, no is the default: overFrom is now and the balance is the schedule alone (£' + q.bal.toFixed(2) + ')');
  ok(!/—/.test(q.q), 'no em dashes in the prompt');
  await p.click('#hbo-no'); await p.waitForTimeout(200);
  r = await p.evaluate(() => ({ gone: !document.getElementById('hbo-ov'), from: state.mortgage.overFrom, bal: hbL2Bal() }));
  ok(r.gone && r.from === q.from && near(r.bal, exp, 0.01), 'no: the earlier payments stay out (£' + r.bal.toFixed(2) + ')');
  await p.evaluate(() => hbOpenMortgageEntry(false)); await p.waitForTimeout(150); await p.click('#hbm-save'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.getElementById('hbo-ov')), 'saving again with the same start does not ask again');
  q = await askOpen([{ amount: 10000, date: m13d }]);
  ok(/You have 1 logged payment \(£10,000\)\. Count it as an overpayment on top of your repayments\?/.test(q.q), 'one payment: ' + q.q.slice(0, 100));
  await p.click('#hbo-yes'); await p.waitForTimeout(300);
  r = await p.evaluate(() => ({ from: state.mortgage.overFrom, stored: JSON.parse(localStorage.getItem('ht3')).mortgage.overFrom, bal: hbL2Bal(), basis: (document.querySelector('.hb-basis') || {}).textContent || '' }));
  ok(r.from === START + '-01' && r.stored === r.from && near(r.bal, 163747.66, 0.005), 'yes: overFrom moves back to the start month and the earlier payment counts (£' + r.bal.toFixed(2) + ')');
  ok(/1 logged overpayment \(£10,000\) counted/.test(r.basis), 'yes: the basis line shows it counted');
  // the entry form: new optional fields, saved additively, synced in ht3 and in the export
  await open(withM({}));
  await p.evaluate(() => hbOpenMortgageEntry(false)); await p.waitForTimeout(200);
  const f = await p.evaluate(() => ({ start: !!document.getElementById('hbm-start'), borrowed: (document.getElementById('hbm-borrowed') || {}).value, adv: !!document.getElementById('hbm-adv') }));
  ok(f.start && f.adv && f.borrowed === '200000', 'the form asks for the start month and amount borrowed (prefilled from their own price and deposit: £' + f.borrowed + ') and offers the advanced option');
  await p.fill('#hbm-start', START); await p.click('.hbm-adv summary'); await p.check('#hbm-adv'); await p.fill('#hbm-sbal', '180000'); await p.fill('#hbm-sat', SAT); await p.fill('#hbm-sover', '100');
  await p.click('#hbm-save'); await p.waitForTimeout(500);
  r = await p.evaluate(async () => ({ m: state.mortgage, stored: JSON.parse(localStorage.getItem('ht3')).mortgage, mode: hbL2Now().mode, exp: (await buildMyDataBundle()).onThisDevice.ht3.mortgage }));
  ok(r.m.start === START && r.m.borrowed === 200000 && r.m.adv && r.m.adv.on === true && r.m.adv.bal === 180000 && r.m.adv.at === SAT && r.m.adv.over === 100 && r.m.lender === 'Test Building Society' && r.m.rate === 4.5 && r.m.termYears === 20, 'saved additively next to the old fields: ' + JSON.stringify(r.m));
  ok(r.stored && r.stored.adv && r.stored.adv.bal === 180000 && r.mode === 'manual', 'stored in ht3 (the synced key), advanced in use');
  ok(r.exp && r.exp.start === START && r.exp.adv && r.exp.adv.over === 100, 'the data export carries the new fields');
  await p.evaluate(() => hbOpenMortgageEntry(false)); await p.waitForTimeout(200);
  await p.uncheck('#hbm-adv'); await p.click('#hbm-save'); await p.waitForTimeout(400);
  r = await p.evaluate(() => ({ m: state.mortgage, mode: hbL2Now().mode }));
  ok(r.mode === 'real' && r.m.adv && r.m.adv.on === false && r.m.adv.bal === 180000, 'switching advanced off keeps the statement figures and goes back to the real schedule');
  // narrow screen: no sideways scroll
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll at 390 px');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
