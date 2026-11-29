// The Budget mortgage drives the Level 2 House Builder (owner, 29 Nov 2026: "1 but this should be explained in a new tour prompting a new
// entry in budget tab for mortage with edplainerer and the house buikder will automatically follow the budget applied to mortgage set in
// the budget. Prompting to allocate money for overpayments which would be manual"). Run: node tests/test_hb_budget_mortgage.js
//
// Hand-worked golden case (interest worked monthly: monthly rate = annual rate / 12, charged on the opening balance; one payment at
// each month end; the Budget payment replaces the annuity payment worked from rate and term):
//   £200,000 borrowed, 4.5%, 25 years, Budget mortgage £1,200 a month. r = 0.045 / 12 = 0.00375.
//   month 1: interest = 200,000 x 0.00375 = £750.00; capital = 1,200 - 750 = £450.00; balance £199,550.00
//   after 12 payments: B (1 + r)^12 - P ((1 + r)^12 - 1) / r = £194,487.220995 -> £194,487.22 (the month-by-month loop gives the same)
//   after 60 payments: £169,784.501537 -> £169,784.50
//   it clears in -ln(1 - 200,000 x 0.00375 / 1,200) / ln 1.00375 = 262.04, so 263 payments (the last one small), 37 sooner than 300
//   no Budget amount: the annuity golden case is unchanged: £1,111.66 a month, £175,715.81 after 60 payments
// Payment below the interest (negative amortisation): the unpaid interest is still owed, so the balance grows, and the basis box says so
//   £700 a month: month 1 interest £750.00, shortfall £50.00, owed £200,050.00; after 12: £200,612.531001 -> £200,612.53
//   £750 a month (exactly the interest): the balance stays at £200,000.00
// Logged overpayments stay manual and on top: £10,000 logged in month 13 with £1,200 a month: after 60 payments
//   169,784.501537 - 10,000 x 1.00375^48 (11,968.1438) = £157,816.36
require('./lib/vi');
const fs = require('fs'); const { chromium } = require('playwright'); const routeThree = require('./three_route');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const near = (a, b, t) => Math.abs(a - b) <= t;
const r_ = 0.00375, grow = (n) => Math.pow(1 + r_, n), closed = (B, P, n) => B * grow(n) - P * (grow(n) - 1) / r_;
const loop = (B, P, n) => { for (let i = 0; i < n; i++) B = B + B * r_ - P; return B; };

// ── 1. the pure engine (node) ────────────────────────────────────
const html = fs.readFileSync(require('./lib/vi').INDEX, 'utf8');
const code = html.split('// <<HB_MORTGAGE_ENGINE')[1].split('// HB_MORTGAGE_ENGINE>>')[0];
let E = null; try { E = new Function(code + ';return{hbSimulate,hbL2Schedule};')(); } catch (e) { ok(false, 'mortgage engine block loads (' + e.message + ')'); }
if (E) {
  ok(near(closed(200000, 1200, 12), 194487.220995, 1e-6) && near(loop(200000, 1200, 12), closed(200000, 1200, 12), 1e-6) && near(closed(200000, 1200, 60), 169784.501537, 1e-6),
    'hand-worked: £1,200 a month leaves £' + closed(200000, 1200, 12).toFixed(6) + ' after 12, £' + closed(200000, 1200, 60).toFixed(6) + ' after 60');
  const real = { borrowed: 200000, start: '2026-11', end: '2051-11', rate: 4.5, value: 250000, typedBal: 199000 };
  const bud = Object.assign({}, real, { budPay: 1200 });
  let s = E.hbL2Schedule(bud, '2026-11');
  ok(s.mode === 'real' && s.budPay === 1200 && near(s.pay, 1200, 1e-9) && near(s.interest, 750, 1e-9) && near(s.capital, 450, 1e-9), 'month 1 with the Budget payment: £' + (s.pay || 0).toFixed(2) + ' = £' + (s.interest || 0).toFixed(2) + ' interest + £' + (s.capital || 0).toFixed(2) + ' capital');
  s = E.hbL2Schedule(bud, '2026-12');
  ok(s.k === 1 && near(s.bal, 199550, 1e-9), 'after 1 payment: £' + s.bal.toFixed(2));
  s = E.hbL2Schedule(bud, '2027-11');
  ok(s.k === 12 && near(s.bal, 194487.22, 0.005) && near(s.bal, loop(200000, 1200, 12), 1e-6), 'after 12 payments: £' + s.bal.toFixed(2) + ' (month by month: £' + loop(200000, 1200, 12).toFixed(2) + ')');
  s = E.hbL2Schedule(bud, '2031-11');
  ok(near(s.bal, 169784.50, 0.005) && near(s.equity, 250000 - 169784.501537, 1e-5), 'after 60 payments: £' + s.bal.toFixed(2) + ', equity £' + s.equity.toFixed(2));
  ok(s.months === 263 && s.shaved === 0 && !s.short && !s.flat && !s.notCleared, 'at £1,200 a month it clears in ' + s.months + ' payments (no overpayments, so nothing shaved)');
  const sim = E.hbSimulate({ loan: 200000, termMonths: 300, start: '2026-11-01', products: [{ months: null, type: 'fixed', rate: 4.5 }], interestMode: 'monthly', fixedPay: 1200 });
  ok(sim.months === 263 && near(sim.schedule[59].close, s.bal, 1e-9) && sim.schedule[262].pay < 1200 && sim.balloon === 0, 'hbSimulate fixedPay: 263 payments, the last £' + sim.schedule[262].pay.toFixed(2));
  // no Budget amount: the annuity golden case, unchanged
  const an = E.hbL2Schedule(real, '2031-11'), an0 = E.hbL2Schedule(real, '2026-11');
  ok(an.budPay === null && near(an.bal, 175715.81, 0.005) && near(an0.pay, 1111.66, 0.005), 'no Budget amount: annuity £' + an0.pay.toFixed(2) + ', £' + an.bal.toFixed(2) + ' after 60');
  [0, -5, '', 'abc', NaN, null, undefined, Infinity].forEach((v) => {
    const x = E.hbL2Schedule(Object.assign({}, real, { budPay: v }), '2031-11');
    ok(x.budPay === null && near(x.bal, an.bal, 1e-9), 'Budget amount ' + String(v) + ': ignored, annuity used');
  });
  // payment below the interest: the balance grows by the unpaid interest, and the engine says so
  const sh = E.hbL2Schedule(Object.assign({}, real, { budPay: 700 }), '2026-12');
  ok(near(sh.bal, 200050, 1e-9) && sh.short === true, '£700 a month: month 1 interest £750, so £' + sh.bal.toFixed(2) + ' is owed (short: ' + sh.short + ')');
  const sh12 = E.hbL2Schedule(Object.assign({}, real, { budPay: 700 }), '2027-11');
  ok(near(sh12.bal, 200612.53, 0.005) && near(sh12.bal, loop(200000, 700, 12), 1e-6) && sh12.short && sh12.notCleared && near(sh12.equity, 250000 - sh12.bal, 1e-9), '£700 a month: after 12 payments £' + sh12.bal.toFixed(2) + ', never paid off at this payment');
  const fl = E.hbL2Schedule(Object.assign({}, real, { budPay: 750 }), '2031-11');
  ok(near(fl.bal, 200000, 1e-6) && fl.flat === true && !fl.short && fl.notCleared, '£750 a month (exactly the interest): the balance stays £' + fl.bal.toFixed(2));
  // overpayments stay manual: a logged £10,000 comes off on top of the Budget payment
  const ov = E.hbL2Schedule(Object.assign({}, bud, { lumps: [{ ym: '2027-11', amount: 10000 }] }), '2031-11');
  const ovx = closed(200000, 1200, 60) - 10000 * grow(48);
  ok(near(ov.bal, 157816.36, 0.005) && near(ov.bal, ovx, 1e-6) && near(ov.cBal, closed(200000, 1200, 60), 1e-6) && ov.lumpN === 1, 'a logged £10,000 in month 13 on top of £1,200 a month: £' + ov.bal.toFixed(2) + ' after 60');
  // no rate: the Budget payment cannot be split into interest and capital, so the estimate stays as it was
  const es = E.hbL2Schedule(Object.assign({}, bud, { rate: null }), '2031-11');
  ok(es.mode === 'estimate' && near(es.bal, 160000, 0.005) && es.budPay === 1200, 'no rate: equal steps unchanged (£' + es.bal + '), the Budget amount is kept for the basis line');
  // the statement option carries forward with the Budget payment too
  const ad = E.hbL2Schedule(Object.assign({}, bud, { adv: { on: true, bal: 180000, at: '2030-11', over: 0 } }), '2031-11');
  ok(ad.mode === 'manual' && near(ad.bal, loop(180000, 1200, 12), 1e-6), 'statement figures: £180,000 carried 12 months at £1,200: £' + ad.bal.toFixed(2));
  // past the end of the term at a payment that does not clear it: the balance left is shown, not zero
  const end = E.hbL2Schedule(Object.assign({}, real, { budPay: 900 }), '2060-01');
  ok(end.k === 300 && end.bal > 0 && near(end.bal, loop(200000, 900, 300), 1e-3) && end.notCleared, '£900 a month: £' + end.bal.toFixed(2) + ' still owed at the end of the term');
}

// ── 2. the app (browser) ─────────────────────────────────────────
const ym = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
const addM = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return d; };
const START = ym(addM(-12)), TODAY = new Date().toISOString().slice(0, 10);
const ht3 = (m) => ({ saved: 50000, target: 250000, houseType: 'semi', depositPct: 20, deposits: [{ amount: 50000, date: '01/10/2021' }], prices: { semi: 250000 },
  houseMode: 'purchased', mortgageActive: true, mortgageBalance: 199000, valuation: 250000, purchase: { price: 250000, deposit: 50000, depositTarget: 50000, date: '2021-10-01' }, payments: [],
  mortgage: Object.assign({ lender: 'Test Building Society', rate: 4.5, fixEnd: null, termYears: 24, entered: TODAY, start: START, borrowed: 200000 }, m || {}) });
const ov = (inc, exp) => ({ income: inc == null ? [] : [{ id: 1, name: 'Salary', amount: inc, cat: 'salary' }], expenses: exp || [] });
const MLINE = (a, x) => Object.assign({ id: 11, name: 'Mortgage', amount: a, category: 'necessity', type: 'ce', cat: 'housing', mtg: true }, x || {});
(async () => {
  const b = await chromium.launch();
  const mk = async (tourDone) => {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' }); await routeThree(ctx);
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('dialog', d => d.accept());
    await p.addInitScript((td) => { localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', pro: true })); localStorage.setItem('vi_pioneer', 'true'); if (td) localStorage.setItem('vi_tour_done', 'done'); }, tourDone);
    return p;
  };
  const load = async (p, h, o, keep) => {
    await p.goto(require('./lib/vi').FILE_URL);
    await p.evaluate(([h, o, keep]) => { localStorage.setItem('ht3', JSON.stringify(h)); localStorage.setItem('pos_ov1', JSON.stringify(o)); if (!keep) localStorage.removeItem('vi_tour_mtg'); }, [h, o, keep]);
    await p.goto(require('./lib/vi').FILE_URL); await p.waitForTimeout(1200); await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#pro-offer-modal{display:none!important}' });
  };
  const tourOn = (p, ms) => p.waitForFunction(() => document.getElementById('vi-tour').classList.contains('on'), null, { timeout: ms }).then(() => true, () => false);
  const house = async (p, wait) => { await p.evaluate(() => showTab('house')); await p.waitForTimeout(600); if (wait) await tourOn(p, wait);
    return p.evaluate(() => { const t = (s) => (document.querySelector(s) || {}).textContent || ''; return { n: hbL2Now(), basis: t('.hb-basis'), panel: t('#hb-hud'), sm: hbSceneMode(), tour: document.getElementById('vi-tour').classList.contains('on') }; }); };
  const p = await mk(false);
  const B12 = loop(200000, 1200, 12);
  // the Budget mortgage drives the schedule
  await load(p, ht3(), ov(3000, [MLINE(1200)]));
  let r = await house(p);
  ok(r.n.mode === 'real' && r.n.k === 12 && near(r.n.bal, B12, 1e-6) && near(r.n.bal, 194487.22, 0.005), 'Level 2 follows the Budget: 12 payments of £1,200, £' + r.n.bal.toFixed(2) + ' owed');
  ok(near(r.sm.eq, (250000 - B12) / 250000, 1e-9), 'the house fills to the same balance (' + (r.sm.eq * 100).toFixed(2) + '%)');
  ok(/From your Budget: £1,200 a month/.test(r.basis), 'the basis box says which payment is used: ' + (r.basis.match(/From your Budget[^.]*/) || [''])[0]);
  ok(/£1,200: £\d[\d,]* interest, £\d[\d,]* off the loan/.test(r.basis), 'the working splits the Budget payment into interest and capital: ' + (r.basis.match(/Next payment[^.]*\./) || [''])[0]);
  ok(/Not regulated by the FCA\. Not financial advice\./.test(r.panel), 'FCA line visible in the Level 2 panel');
  ok(!r.tour, 'no tour without the first-run tour done (never stacks on it)');
  // no Budget amount: the annuity, exactly as before
  await load(p, ht3({ start: ym(addM(-60)), termYears: 20 }), ov(3000, []));
  r = await house(p);
  ok(near(r.n.bal, 175715.81, 0.005) && !/From your Budget/.test(r.basis) && r.n.budPay === null, 'no Budget mortgage: the annuity, £' + r.n.bal.toFixed(2) + ' after 60, no "From your Budget"');
  // an older Budget line named Mortgage in Rent / Mortgage (no flag) is used
  await load(p, ht3(), ov(3000, [{ id: 7, name: 'Mortgage (Halifax)', amount: 1200, category: 'necessity', type: 'ce', cat: 'housing' }, { id: 8, name: 'Mortgage overpayment', amount: 100, category: 'necessity', type: 'cn', cat: 'housing' }]));
  r = await house(p);
  ok(near(r.n.bal, B12, 1e-6) && /From your Budget: £1,200 a month/.test(r.basis), 'an existing "Mortgage" line in Rent / Mortgage is used (the overpayment line is not counted as the payment)');
  // older lines that only mention a mortgage (insurance, fee) are not the payment: with the real payment present they add nothing
  const LG = (id, name, a) => ({ id, name, amount: a, category: 'necessity', type: 'ce', cat: 'housing' });
  await load(p, ht3(), ov(3000, [LG(7, 'Mortgage', 1200), LG(8, 'Mortgage protection insurance', 40), LG(9, 'Mortgage fee', 25)]));
  r = await house(p);
  ok(near(r.n.bal, B12, 1e-6) && /From your Budget: £1,200 a month/.test(r.basis), 'a legacy "Mortgage" line is counted; "Mortgage protection insurance" and "Mortgage fee" are not (£1,200, not £1,265)');
  // only insurance and fee lines: no payment found, the annuity as before
  await load(p, ht3({ start: ym(addM(-60)), termYears: 20 }), ov(3000, [LG(8, 'Mortgage protection insurance', 40), LG(9, 'Mortgage fee', 25), LG(10, 'Mortgage broker advice', 300)]));
  r = await house(p);
  ok(r.n.budPay === null && !/From your Budget/.test(r.basis) && near(r.n.bal, 175715.81, 0.005), 'only insurance, fee and broker lines: no Budget payment, the annuity (£' + r.n.bal.toFixed(2) + ' after 60)');
  // payment below the interest: said plainly, the balance grows
  await load(p, ht3(), ov(3000, [MLINE(700)]));
  r = await house(p);
  ok(/Your payment does not cover the interest/.test(r.basis) && r.n.bal > 200000 && near(r.n.bal, loop(200000, 700, 12), 1e-6), 'below the interest: "Your payment does not cover the interest", £' + r.n.bal.toFixed(2) + ' owed');
  // the overpayment prompt: only with unassigned money, and it moves nothing
  await load(p, ht3(), ov(3000, [MLINE(1200)]));
  r = await house(p);
  const PROMPT = 'Want to pay it off sooner? Set money aside for overpayments in your Budget and log them here when you pay.';
  ok(r.basis.indexOf(PROMPT) >= 0, 'unassigned £1,800: the overpayment prompt shows');
  const before = await p.evaluate(() => JSON.stringify({ e: ovState.expenses, pay: state.payments, bal: hbL2Bal(), ht3: localStorage.getItem('ht3') }));
  await p.click('.hb-basis a.hb-mtg-link'); await p.waitForTimeout(700);
  const after = await p.evaluate(() => ({ tab: (document.querySelector('.tab-panel.active') || {}).id, card: !!document.getElementById('bd-mtg'), inView: (() => { const e = document.getElementById('bd-mtg'); if (!e) return false; const q = e.getBoundingClientRect(); return q.top < innerHeight && q.bottom > 0; })(), snap: JSON.stringify({ e: ovState.expenses, pay: state.payments, bal: hbL2Bal(), ht3: localStorage.getItem('ht3') }) }));
  ok(after.tab === 'tab-budget' && after.card && after.inView, 'the link opens the Budget at the mortgage entry');
  ok(after.snap === before, 'the prompt moves no money: Budget lines, payments and the balance are unchanged');
  await load(p, ht3(), ov(1200, [MLINE(1200)]));
  r = await house(p);
  ok(r.basis.indexOf(PROMPT) < 0, 'nothing unassigned: no overpayment prompt');
  // the Budget mortgage entry: explainer, add, saved additively, synced key and export
  await load(p, ht3(), ov(3000, []));
  await p.evaluate(() => showTab('budget')); await p.waitForTimeout(500);
  const card = await p.evaluate(() => (document.getElementById('bd-mtg') || {}).textContent || '');
  ok(/Your monthly mortgage payment\. The House Builder uses it to show how much of your home you own\./.test(card), 'Budget mortgage entry with its explainer: ' + card.slice(0, 140));
  ok(!/—/.test(card), 'no em dashes in the entry');
  await p.fill('#bd-mtg-amt', '1200'); await p.click('#bd-mtg-save'); await p.waitForTimeout(400);
  r = await p.evaluate(async () => { const L = ovState.expenses.filter((x) => x.mtg); return { L, stored: JSON.parse(localStorage.getItem('pos_ov1')).expenses, exp: (await buildMyDataBundle()).onThisDevice.pos_ov1.expenses, bal: hbL2Bal(), left: bdState().left }; });
  ok(r.L.length === 1 && r.L[0].name === 'Mortgage' && r.L[0].amount === 1200 && r.L[0].cat === 'housing' && r.L[0].type === 'ce', 'adding it makes one Mortgage line in Rent / Mortgage, committed essential: ' + JSON.stringify(r.L[0]));
  ok(r.stored.some((x) => x.mtg && x.amount === 1200) && r.exp.some((x) => x.mtg && x.amount === 1200), 'saved in pos_ov1 (the synced key) and carried in the export');
  ok(near(r.bal, B12, 1e-6) && near(r.left, 1800, 1e-9), 'the house follows straight away (£' + r.bal.toFixed(2) + ') and the Budget counts it (£' + r.left + ' left)');
  await p.fill('#bd-mtg-amt', '1250'); await p.click('#bd-mtg-save'); await p.waitForTimeout(300);
  r = await p.evaluate(() => ovState.expenses.filter((x) => x.mtg).map((x) => x.amount));
  ok(r.length === 1 && r[0] === 1250, 'saving again edits the same line, never a second one');
  await p.fill('#bd-mtg-amt', ''); await p.click('#bd-mtg-save'); await p.waitForTimeout(200);
  r = await p.evaluate(() => ovState.expenses.filter((x) => x.mtg).map((x) => x.amount));
  ok(r[0] === 1250, 'empty or bad input changes nothing');
  ok(p.errs.length === 0, 'no page errors ' + p.errs.slice(0, 3).join(' | '));
  // the tour: once, for a Level 2 user without the entry, skippable, never stacked on the first-run tour
  const q = await mk(true);
  await load(q, ht3(), ov(3000, []));
  r = await house(q, 4000);
  const t1 = await q.evaluate(() => ({ on: document.getElementById('vi-tour').classList.contains('on'), title: document.getElementById('vt-title').textContent, body: document.getElementById('vt-body').textContent, skip: document.getElementById('vt-skip').textContent, flag: localStorage.getItem('vi_tour_mtg') }));
  ok(t1.on && /Budget/.test(t1.title) && /overpay/i.test(t1.body) && /by hand|log/i.test(t1.body) && t1.flag, 'the tour step opens on the House Builder: "' + t1.title + '": ' + t1.body);
  ok(/Close/.test(t1.skip), 'it can be closed at any step (' + t1.skip + ')');
  await q.click('#vt-next'); await q.waitForTimeout(900);
  const t2 = await q.evaluate(() => ({ tab: (document.querySelector('.tab-panel.active') || {}).id, title: document.getElementById('vt-title').textContent, body: document.getElementById('vt-body').textContent }));
  ok(t2.tab === 'tab-budget' && /Your monthly mortgage payment\. The House Builder uses it to show how much of your home you own\./.test(t2.body), 'step 2 shows the Budget entry with the explainer: "' + t2.title + '"');
  await q.click('#vt-next'); await q.waitForTimeout(400);
  const t3 = await q.evaluate(() => ({ on: document.getElementById('vi-tour').classList.contains('on'), focus: document.activeElement && document.activeElement.id, done: localStorage.getItem('vi_tour_done') }));
  ok(!t3.on && t3.focus === 'bd-mtg-amt' && t3.done === 'done', 'Finish closes it and puts the cursor in the mortgage amount (first-run tour flag untouched)');
  await load(q, ht3(), ov(3000, []), true);
  r = await house(q, 4000);
  ok(!r.tour, 'shown once: not again on the next visit');
  await load(q, ht3(), ov(3000, [MLINE(1200)]));
  r = await house(q, 4000);
  ok(!r.tour, 'not shown when the Budget already has the mortgage');
  await load(q, Object.assign(ht3(), { houseMode: null }), ov(3000, []));
  r = await house(q, 4000);
  ok(!r.tour, 'not shown at Level 1');
  // skip: Escape closes it and it stays closed
  await load(q, ht3(), ov(3000, []));
  r = await house(q, 4000);
  await q.keyboard.press('Escape'); await q.waitForTimeout(200);
  const esc = await q.evaluate(() => ({ on: document.getElementById('vi-tour').classList.contains('on'), flag: localStorage.getItem('vi_tour_mtg') }));
  ok(r.tour && !esc.on && esc.flag === 'skipped', 'Escape skips it, and it is not shown again (tour ' + r.tour + ', ' + JSON.stringify(esc) + ')');
  // narrow screens
  for (const w of [390]) { await q.setViewportSize({ width: w, height: 844 }); await q.evaluate(() => showTab('budget')); await q.waitForTimeout(300);
    ok(await q.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll at ' + w + ' px'); }
  ok(q.errs.length === 0, 'no page errors (tour) ' + q.errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
