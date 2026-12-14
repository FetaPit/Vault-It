// Deck v5 scenario model (tools/deck5_model.js, docs/briefs/DECK5_MODEL.md).
// Owner go, 13 Dec 2026: model both forecasts and show a consumer-only case. Docs and a model only.
//   1. the model reproduces the v2 plan exactly (revenue 16,900 / 59,000 / 196,000, net -600 / 0 / 6,000)
//   2. v3 is reconciled: same consumer line, partner line 52,500 / 625,000, 20 licences
//   3. unit economics match docs/research/cost_to_serve.md (5.66 / 4.66, 0.021 / 0.24, 8 and 10 payers)
//   4. scenario maths: 0% partner is the consumer-only case, a delay never raises revenue, 2% never beats 4%
//   5. missing inputs stay PLACEHOLDER [NEEDS PETE]; nothing is guessed
//   6. the doc matches the script, and the truth rules hold (no "paying customers", no em dashes, no names)
const fs = require('fs');
const path = require('path');
const m = require('../tools/deck5_model.js');

let failed = 0;
function ok(cond, msg) { if (cond) console.log('ok   ' + msg); else { failed++; console.log('FAIL ' + msg); } }
function near(a, b, tol, msg) { ok(Math.abs(a - b) <= (tol == null ? 0.5 : tol), msg + ' (got ' + a + ', want ' + b + ')'); }

// 1. v2 plan reproduced exactly
const plan = m.scenario({});
[16900, 59000, 196000].forEach((v, y) => near(plan.revY[y], v, 0.5, 'v2 revenue Y' + (y + 1)));
[17500, 59000, 190000].forEach((v, y) => near(plan.costY[y], v, 0.5, 'v2 costs Y' + (y + 1)));
[-600, 0, 6000].forEach((v, y) => near(plan.netY[y], v, 0.5, 'v2 net Y' + (y + 1)));
[14400, 33000, 96000].forEach((v, y) => near(plan.consumerY[y], v, 0.5, 'v2 consumer Y' + (y + 1)));
[2500, 26000, 100000].forEach((v, y) => near(plan.partnerY[y], v, 0.5, 'v2 partner Y' + (y + 1)));
ok(m.otherDerived().join() === '4500,11000,10000', 'other (derived) costs are the gap to the plan totals');

// 2. v3 reconciliation
const rc = m.reconciliation();
ok(rc.v3ConsumerY1 === 14400 && rc.v3ConsumerY3 === 96000, 'v3 consumer line equals v2 (derived)');
near(rc.v2Share[2], 0.51, 0.005, 'v2 Y3 partner share is 51%');
near(rc.v3ShareY3, 0.867, 0.001, 'v3 Y3 partner share is 87%');
ok(rc.gapY3 === 525000 && rc.gapY1 === 50000, 'partner gap Y1 50,000 and Y3 525,000');
near(rc.v3PerLicenceY3, 31250, 0.5, 'v3 partner revenue per licence');
ok(m.INPUTS.v3.b2bY2 === null && m.INPUTS.v3.costs === null, 'v3 Year 2 and costs are not invented');

// 2b. Business Plan v3 as shown in the live deck is the reference scenario
const bp = m.INPUTS.bp3;
ok(bp.base.join() === '6160,55068,118270', 'BP v3 base revenue 6,160 / 55,068 / 118,270');
ok(bp.best.join() === '20793,141137,429814', 'BP v3 best revenue 20,793 / 141,137 / 429,814');
ok(bp.subs.join() === '101,318,580' && bp.partnerUsers[1] === 833 && bp.partnerUsers[2] === 4500, 'BP v3 subscribers and partner-funded users');
ok(bp.costY3 === 149822 && bp.base[2] - bp.costY3 === -31552, 'BP v3 Y3 costs 149,822, net -31,552 (does not break even)');
const sp = m.bp3Split();
near(sp.partner, 88702.5, 0.01, 'Y3 partner line is 75% of 118,270');
near(sp.partner + sp.consumer, 118270, 0.001, 'Y3 consumer plus partner equals the base revenue');
const b100 = m.bp3Scenario({}), b0 = m.bp3Scenario({ share: 0 }), b0low = m.bp3Scenario({ share: 0, conv: 0.02 });
near(b100.revenue, 118270, 0.5, 'BP v3 scenario at 100% partner and 4% reproduces the deck Y3 revenue');
near(b100.net, -31552, 0.5, 'BP v3 scenario reproduces the deck Y3 net');
near(b0.revenue, sp.consumer, 0.001, 'consumer-only is the derived consumer line');
near(b0low.revenue, sp.consumer / 2, 0.001, '2% halves the consumer line');
let monotone = true;
for (const c of [0.04, 0.02]) for (const sh of [0, 0.25, 0.5, 1]) for (const d of [0, 6, 12]) {
  const r = m.bp3Scenario({ conv: c, share: sh, delay: d });
  if (r.net >= 0) monotone = false;                       // no partner or delay case breaks even in Y3
  if (r.revenue > m.bp3Scenario({ conv: c, share: sh }).revenue + 1e-9) monotone = false;
}
ok(monotone, 'no BP v3 Year 3 case breaks even, and a delay never raises revenue');
near(m.bp3BreakEvenPartnerMultiple(0.04), (149822 - sp.consumer) / sp.partner, 1e-9, 'partner multiple needed to break even in Y3');
ok(m.bp3BreakEvenPartnerMultiple(0.04) > 1.3 && m.bp3BreakEvenPartnerMultiple(0.04) < 1.4, 'about 1.36 times the base partner line');
ok(m.INPUTS.bp3CostsY1Y2 === null && m.INPUTS.bp3SplitY2 === null && m.INPUTS.bp3BestCosts === null, 'BP v3 Y1/Y2 costs, Y2 split and best costs are not invented');
const rendered = m.render();
ok(/Reference scenario: Business Plan v3/.test(rendered) && rendered.indexOf('Reference scenario') < rendered.indexOf('Appendix'), 'BP v3 leads, older plans are in the appendix');

// 3. unit economics
const u = m.unitEconomics();
near(u.rows[0].net, 5.66, 1e-9, 'net of Stripe 5.66');
near(u.rows[1].net, 4.66, 1e-9, 'net of Stripe 4.66 once VAT-registered');
near(m.INPUTS.ctsTypical, 0.021, 1e-9, 'cost to serve typical 0.021');
near(m.INPUTS.ctsHeavy, 0.24, 1e-9, 'cost to serve heavy 0.24');
ok(m.INPUTS.fixedLow === 37.5 && m.INPUTS.fixedHigh === 45, 'fixed infrastructure 37.50 to 45');
ok(u.breakEvenPayers[0].high === 8 && u.breakEvenPayers[1].high === 10, 'payers to cover 45 a month: 8 and 10 (cost_to_serve.md 4d)');

// 4. scenario maths
const co4 = m.scenario({ share: 0 });
[14400, 33000, 96000].forEach((v, y) => near(co4.revY[y], v, 0.5, 'consumer-only (partner 0%) revenue Y' + (y + 1)));
const co2 = m.scenario({ share: 0, conv: 0.02 });
near(co2.revY[2], 48000, 0.5, '2% halves the payer line in Y3');
near(co2.revY[0], 14400 - (14400 - 8940) / 2, 0.5, '2% halves payer revenue but not Founding Members in Y1');
for (const s of [0, 0.25, 0.5, 1]) for (const d of [0, 6, 12]) {
  const a = m.scenario({ share: s, delay: d }), b = m.scenario({ share: s, delay: d, conv: 0.02 });
  const base = m.scenario({ share: s });
  ok(b.revY.every((v, i) => v <= a.revY[i] + 1e-6), '2% never beats 4% (share ' + s + ', delay ' + d + ')');
  ok(a.revY.every((v, i) => v <= base.revY[i] + 1e-6), 'delay never raises revenue (share ' + s + ', delay ' + d + ')');
}
const half = m.scenario({ share: 0.5 }), full = m.scenario({ share: 1 });
near(half.partnerY[2], full.partnerY[2] / 2, 0.5, 'partner 50% is half of 100%');
ok(m.scenario({ share: 1, delay: 12 }).partnerY[0] === 0, 'a 12-month delay leaves no partner revenue in Y1');
near(m.scenario({ share: 1, delay: 12 }).partnerY[1], 2500, 0.5, 'a 12-month delay moves Y1 partner revenue into Y2');
ok(plan.breakEven != null && plan.net[plan.breakEven - 1] >= 0 && (plan.breakEven === 1 || plan.net[plan.breakEven - 2] < 0), 'break-even month is the first month of a sustained non-negative run');
ok(co4.breakEven == null, 'consumer-only does not break even inside 36 months on the plan cost base');
ok(plan.peakDeficit >= 0 && co4.peakDeficit > plan.peakDeficit, 'opening cash needed is higher with less partner revenue');
ok(plan.raiseHeadroom > 0 && plan.raiseHeadroom <= m.INPUTS.raise, 'raise headroom is positive and no more than the raise');
// month labels: month 1 is Dec 2026, month 4 is Mar 2027
ok(m.monthLabel(1) === 'M1 (Dec 2026)' && m.monthLabel(4) === 'M4 (Mar 2027)' && m.monthLabel(36) === 'M36 (Nov 2029)', 'month labels');

// 5. missing inputs stay placeholders
['openingCash', 'currentMonthlyBurn', 'staffPlan', 'churn', 'partnerPipeline', 'vatStatus', 'activePerPartner', 'signupsPerMonth', 'b2bTimingInYear', 'raiseHires']
  .forEach(k => ok(m.INPUTS[k] === null, 'input ' + k + ' is null (PLACEHOLDER), not guessed'));
const text = m.render();
ok(text.includes('PLACEHOLDER [NEEDS PETE]'), 'output prints PLACEHOLDER [NEEDS PETE]');
ok(m.scenario({}).runwayNoRaise === null, 'runway is not computed without cash on hand');
ok(/needs P1/.test(text), 'runway column points at the cash placeholder');

// 6. the doc matches the script, and the truth rules hold
const doc = fs.readFileSync(m.DOC, 'utf8');
ok(doc === m.writeDoc(), 'DECK5_MODEL.md generated block is in sync (run node tools/deck5_model.js --write)');
const both = doc + '\n' + fs.readFileSync(path.join(__dirname, '..', 'tools', 'deck5_model.js'), 'utf8');
ok(!/paying customers/i.test(both), 'never "paying customers"');
ok(!/—/.test(both), 'no em dashes');
ok(!/–/.test(doc), 'no en dashes in the doc');
ok(!/slava|nausheen|matt black|eligent/i.test(both), 'no investor, adviser or deal names');
ok(!/sk-[A-Za-z0-9]{10,}|eyJ[A-Za-z0-9_-]{20,}|service_role|RESEND_API_KEY|PIN_PEPPER/.test(both), 'no secrets');
ok(doc.includes('Not regulated by the FCA. Not financial advice.'), 'FCA line present');
ok(/2 customers on paid plans, in their free trial/.test(doc), 'truth-rule wording for the two trials');
ok(/No partner claim until one is agreed in writing/.test(doc), 'no partner claim rule stated');
ok(/Revenue to date is £0/.test(doc), 'revenue to date stated as £0');
ok(/investor feedback/.test(doc), 'says "investor feedback"');

if (failed) { console.log('FAILURES ' + failed); process.exit(1); }
console.log('ALL OK');
